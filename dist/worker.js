// src/shared/agent-state.ts
/**
* Buckets an agent state; `blocked` and `waiting` both mean the agent needs a person.
* @param state The agent state reported by Orca.
* @returns The dashboard group the state belongs to.
*/
function groupOf(state) {
	if (state === "blocked" || state === "waiting") return "attention";
	return state === "working" ? "running" : "done";
}
// src/worker/agent-rows.ts
/**
* Joins one workspace's agents with the workspace and gives each a unique key.
* @param workspace The workspace the agents run in.
* @param agents What `agents.list` answered for it.
* @returns One row per agent.
*/
function toRows(workspace, agents) {
	const seen = /* @__PURE__ */ new Set();
	return agents.map((agent, index) => {
		let key = `${workspace.id}:${agent.terminalId ?? agent.sessionId ?? `#${index}`}`;
		while (seen.has(key)) key += "+";
		seen.add(key);
		return {
			agent: agent.agent,
			branch: workspace.branch,
			key,
			project: workspace.project,
			state: agent.state,
			stateStartedAt: agent.stateStartedAt,
			task: agent.task?.title ?? null,
			terminalId: agent.terminalId,
			title: agent.title,
			workspaceId: workspace.id,
			workspaceName: workspace.name
		};
	});
}
const GROUP_ORDER = {
	attention: 0,
	done: 2,
	running: 1
};
/**
* Orders rows: needs-you first, then running, then done; longest-waiting first, except done
* which lists the newest first.
* @param rows Rows in any order.
* @returns A new sorted array.
*/
function sortRows(rows) {
	return [...rows].sort((a, b) => {
		const groupA = groupOf(a.state);
		const groupB = groupOf(b.state);
		if (groupA !== groupB) return GROUP_ORDER[groupA] - GROUP_ORDER[groupB];
		return (groupA === "done" ? b.stateStartedAt - a.stateStartedAt : a.stateStartedAt - b.stateStartedAt) || a.workspaceName.localeCompare(b.workspaceName) || a.key.localeCompare(b.key);
	});
}
// src/worker/map-pool.ts
/**
* Runs `work` over `items` with at most `limit` calls in flight.
* @param items What to process.
* @param limit Most concurrent calls.
* @param work Async step run for each item.
* @returns Resolves when every item is done; rejects with the first failure.
*/
async function mapPool(items, limit, work) {
	let next = 0;
	const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
		while (next < items.length) {
			const item = items[next];
			next += 1;
			await work(item);
		}
	});
	await Promise.all(lanes);
}
// src/worker/agent-collector-service.ts
const CONCURRENCY = 4;
/**
* Reads agents from the host and keeps the latest rows per workspace.
* @param orca The worker API.
* @returns The collector handle.
*/
function createAgentCollector(orca) {
	const workspaces = /* @__PURE__ */ new Map();
	const rowsByWorkspace = /* @__PURE__ */ new Map();
	let truncated = false;
	async function fetchWorkspace(workspace) {
		try {
			const { agents } = await orca.host.call("agents.list", { workspaceId: workspace.id });
			rowsByWorkspace.set(workspace.id, toRows(workspace, agents));
		} catch (error) {
			orca.log(`agents.list failed for ${workspace.id}: ${error.message}`);
		}
	}
	async function refreshAll() {
		const list = await orca.host.call("workspace.list", { includeStatus: true });
		truncated = list.truncated || list.statusTruncated === true;
		workspaces.clear();
		const active = [];
		for (const workspace of list.workspaces) {
			const meta = {
				branch: workspace.branch,
				id: workspace.id,
				name: workspace.name,
				project: workspace.project ?? null
			};
			workspaces.set(workspace.id, meta);
			if (workspace.status?.state === "inactive") rowsByWorkspace.delete(workspace.id);
			else active.push(meta);
		}
		for (const id of [...rowsByWorkspace.keys()]) if (!workspaces.has(id)) rowsByWorkspace.delete(id);
		await mapPool(active, CONCURRENCY, fetchWorkspace);
	}
	async function refreshWorkspaces(ids) {
		const known = [];
		for (const id of ids) {
			const workspace = workspaces.get(id);
			if (!workspace) return refreshAll();
			known.push(workspace);
		}
		await mapPool(known, CONCURRENCY, fetchWorkspace);
	}
	return {
		refreshAll,
		refreshWorkspaces,
		rows: () => [...rowsByWorkspace.values()].flat(),
		truncated: () => truncated
	};
}
// src/shared/row-format.ts
/**
* Display name of a row: the agent's title, else its task, else its kind.
* @param row The row to name.
* @returns A non-empty label.
*/
function rowTitle(row) {
	return row.title?.trim() || row.task?.trim() || row.agent || "Agent";
}
// src/worker/transitions.ts
/**
* Finds agents worth telling the person about, by comparing with the last snapshot.
* @param previous State of each row key last time.
* @param rows The rows now.
* @returns Rows that now need the person, and rows that just finished.
*/
function findTransitions(previous, rows) {
	const attention = [];
	const finished = [];
	for (const row of rows) {
		const before = previous.get(row.key);
		const wasAttention = before !== void 0 && groupOf(before) === "attention";
		if (groupOf(row.state) === "attention" && !wasAttention) attention.push(row);
		else if (row.state === "done" && before !== void 0 && before !== "done") finished.push(row);
	}
	return {
		attention,
		finished
	};
}
// src/worker/notifier-service.ts
function describe(rows) {
	return rows.map(rowTitle).join(", ");
}
async function show(orca, rows, single, many) {
	const [first] = rows;
	if (!first) return;
	const one = rows.length === 1;
	await orca.host.call("notifications.show", {
		body: one ? `${first.workspaceName}: ${describe(rows)}` : describe(rows),
		title: one ? single : `${rows.length} ${many}`
	});
}
/**
* Builds a notifier that remembers each agent's last state and tells the person when one
* needs them or finishes, as the plugin settings allow. The first call only records state.
* @param orca The worker API.
* @returns A function to call with the rows after every refresh.
*/
function createNotifier(orca) {
	let lastStates = null;
	return async (rows) => {
		const previous = lastStates;
		lastStates = new Map(rows.map((row) => [row.key, row.state]));
		if (!previous) return;
		const { attention, finished } = findTransitions(previous, rows);
		if (attention.length === 0 && finished.length === 0) return;
		const settings = await orca.settings.get();
		if (attention.length > 0 && settings.notifyAttention !== false) await show(orca, attention, "An agent needs you", "agents need you");
		if (finished.length > 0 && settings.notifyDone === true) await show(orca, finished, "An agent finished", "agents finished");
	};
}
// src/worker/refresh-scheduler-service.ts
/**
* Debounces and serialises refreshes: one runs at a time, and a request during a run
* asks for exactly one more.
* @param run The refresh to perform.
* @param onError Called when `run` throws; the scheduler keeps going.
* @param debounceMs Default delay of `schedule`.
* @returns The scheduler handle.
*/
function createRefreshScheduler(run, onError, debounceMs) {
	let timer;
	let inflight = null;
	let pending = false;
	function flush() {
		if (inflight) {
			pending = true;
			return inflight;
		}
		inflight = (async () => {
			try {
				do {
					pending = false;
					await run();
				} while (pending);
			} catch (error) {
				onError(error);
			} finally {
				inflight = null;
			}
		})();
		return inflight;
	}
	return {
		dispose() {
			if (timer) clearTimeout(timer);
			timer = void 0;
		},
		flush,
		schedule(delayMs = debounceMs) {
			if (timer) return;
			timer = setTimeout(() => {
				timer = void 0;
				flush();
			}, delayMs);
		}
	};
}
// src/shared/row-counts.ts
/**
* Counts rows per dashboard group.
* @param rows Rows to count.
* @returns The count of each group and the total.
*/
function countRows(rows) {
	const counts = {
		attention: 0,
		done: 0,
		running: 0,
		total: rows.length
	};
	for (const row of rows) counts[groupOf(row.state)] += 1;
	return counts;
}
// src/worker/status-bar-service.ts
/**
* Writes the dashboard counts to the plugin's `summary` status bar item.
* @param orca The worker API.
* @param rows Every agent row.
* @returns Resolves once the host has applied the update.
*/
async function updateStatusBar(orca, rows) {
	const counts = countRows(rows);
	const tooltip = `${counts.attention} need you · ${counts.running} running · ${counts.done} done`;
	const id = "summary";
	if (counts.total === 0) await orca.host.call("statusBar.update", {
		icon: "agent",
		id,
		text: "No agents",
		tone: "neutral",
		tooltip
	});
	else if (counts.attention > 0) await orca.host.call("statusBar.update", {
		icon: "warning",
		id,
		text: `${counts.attention} need you`,
		tone: "warning",
		tooltip
	});
	else if (counts.running > 0) await orca.host.call("statusBar.update", {
		icon: "activity",
		id,
		text: `${counts.running} running`,
		tone: "accent",
		tooltip
	});
	else await orca.host.call("statusBar.update", {
		icon: "check",
		id,
		text: `${counts.done} done`,
		tone: "success",
		tooltip
	});
}
// src/worker/agent-sync-service.ts
const EVENT_DEBOUNCE_MS = 400;
const FULL_REFRESH_MS = 6e4;
/**
* Keeps one snapshot of every agent: patches it on host events, rebuilds it on a timer, and
* pushes each change to open panels, the status bar and notifications.
* @param orca The worker API.
* @returns The sync handle.
*/
function createAgentSync(orca) {
	const collector = createAgentCollector(orca);
	const notify = createNotifier(orca);
	const dirty = /* @__PURE__ */ new Set();
	let needFull = true;
	let loaded = false;
	let snapshot = {
		rows: [],
		truncated: false,
		updatedAt: 0
	};
	async function publish() {
		const rows = sortRows(collector.rows());
		snapshot = {
			rows,
			truncated: collector.truncated(),
			updatedAt: Date.now()
		};
		loaded = true;
		orca.panels.post("agents.changed", snapshot);
		const results = await Promise.allSettled([notify(rows), updateStatusBar(orca, rows)]);
		for (const result of results) if (result.status === "rejected") orca.log(`publish side effect failed: ${String(result.reason)}`);
	}
	async function refresh() {
		const ids = [...dirty];
		dirty.clear();
		if (needFull) {
			needFull = false;
			await collector.refreshAll();
		} else if (ids.length > 0) await collector.refreshWorkspaces(ids);
		await publish();
	}
	const scheduler = createRefreshScheduler(refresh, (error) => {
		needFull = true;
		orca.log(`refresh failed: ${error.message}`);
	}, EVENT_DEBOUNCE_MS);
	const requestFull = () => {
		needFull = true;
		scheduler.schedule();
	};
	orca.events.on("agent.status.changed", (event) => {
		const id = event.workspaceListId ?? event.workspaceId;
		if (id) dirty.add(id);
		else needFull = true;
		scheduler.schedule();
	});
	orca.events.on("workspace.created", requestFull);
	orca.events.on("workspace.removed", requestFull);
	const interval = setInterval(() => {
		needFull = true;
		scheduler.schedule(0);
	}, FULL_REFRESH_MS);
	scheduler.schedule(0);
	return {
		dispose() {
			clearInterval(interval);
			scheduler.dispose();
		},
		async snapshot() {
			if (!loaded) {
				needFull = true;
				await scheduler.flush();
			}
			return snapshot;
		}
	};
}
// src/worker/focus-agent-service.ts
/**
* Shows an agent's terminal, or its workspace when it has no terminal or focusing it fails.
* @param orca The worker API.
* @param target The terminal and workspace of the agent.
* @param target.terminalId The terminal to focus, or null.
* @param target.workspaceId The workspace to open as a fallback.
* @returns Whether Orca moved to it.
*/
async function focusAgent(orca, target) {
	if (target.terminalId) try {
		return await orca.host.call("terminal.focus", { terminalId: target.terminalId });
	} catch (error) {
		orca.log(`terminal.focus failed, opening the workspace instead: ${error.message}`);
	}
	await orca.host.call("workspace.open", { workspaceId: target.workspaceId });
	return { focused: true };
}
// src/worker/worker-main.ts
let sync = null;
/**
* Starts the agent sync and answers the panel's requests.
* @param orca The worker API Orca passes in.
*/
function activate(orca) {
	const current = createAgentSync(orca);
	sync = current;
	orca.panels.handle("agents.snapshot", () => current.snapshot());
	orca.panels.handle("agents.focus", (target) => focusAgent(orca, target));
}
/** Stops the sync timers before Orca stops the worker. */
function deactivate() {
	sync?.dispose();
	sync = null;
}
export { deactivate, activate as default };
