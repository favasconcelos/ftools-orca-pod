import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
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
			tabSessionId: null,
			task: agent.task?.title ?? null,
			terminalId: agent.terminalId,
			title: agent.title,
			workspaceId: workspace.id,
			workspaceName: workspace.name
		};
	});
}
/**
* Splits one terminal row into a row per OpenCode tab. The tabs share the terminal, so
* pressing any of them focuses it.
* @param row The row Orca reported for the terminal.
* @param tabs The status of each tab, in tab order.
* @returns One row per tab, keyed by session.
*/
function toTabRows(row, tabs) {
	return tabs.map((tab) => ({
		...row,
		key: `${row.key}#${tab.sessionId}`,
		state: tab.state,
		stateStartedAt: tab.stateStartedAt,
		tabSessionId: tab.sessionId,
		task: null,
		title: tab.title || row.title
	}));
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
// src/worker/opencode-data.ts
function isRecord$1(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
function numberOrNull(value) {
	return typeof value === "number" ? value : null;
}
function withoutTrailingSlash(path) {
	return path.length > 1 ? path.replace(/\/+$/, "") : path;
}
function directoriesOf(raw) {
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return {};
	}
	return isRecord$1(parsed) && isRecord$1(parsed.cwd) ? parsed.cwd : {};
}
function tabsOf(entry) {
	return (isRecord$1(entry) && Array.isArray(entry.tabs) ? entry.tabs : []).flatMap((tab) => {
		if (!isRecord$1(tab) || typeof tab.sessionID !== "string") return [];
		return [{
			sessionId: tab.sessionID,
			title: typeof tab.title === "string" ? tab.title : ""
		}];
	});
}
/**
* Reads the tabs OpenCode's TUI has open for a directory from its `tabs.json` state file.
* @param raw The file's text.
* @param directory The directory the TUI was started in.
* @returns The open tabs in order; empty when the file is malformed or the directory has none.
*/
function parseTabs(raw, directory) {
	const wanted = withoutTrailingSlash(directory);
	return tabsOf(Object.entries(directoriesOf(raw)).find(([key]) => withoutTrailingSlash(key) === wanted)?.[1]);
}
/**
* Finds where a session sits in the tab strip of whichever directory holds it.
* @param raw The text of `tabs.json`.
* @param sessionId The session to find.
* @returns Its place counting from 1, or null when no directory has it open.
*/
function tabPosition(raw, sessionId) {
	for (const entry of Object.values(directoriesOf(raw))) {
		const index = tabsOf(entry).findIndex((tab) => tab.sessionId === sessionId);
		if (index >= 0) return index + 1;
	}
	return null;
}
/**
* Reads the ids of the running sessions from `GET /api/session/active` (its `data`).
* @param data The response's `data` value.
* @returns The ids of the sessions whose agent is running.
*/
function parseActiveIds(data) {
	return new Set(isRecord$1(data) ? Object.keys(data) : []);
}
/**
* Tells whether a list response (`/form`, `/permission`) holds anything pending.
* @param data The response's `data` value.
* @returns True when the list has at least one item.
*/
function hasPending(data) {
	return Array.isArray(data) && data.length > 0;
}
/**
* Reads the timestamps of a session from `GET /api/session/{id}` (its `data`).
* @param data The response's `data` value.
* @returns The times it reports; null for each one it does not.
*/
function parseSessionTimes(data) {
	const time = isRecord$1(data) && isRecord$1(data.time) ? data.time : {};
	return {
		busy: numberOrNull(time.busy),
		idle: numberOrNull(time.idle),
		updated: numberOrNull(time.updated)
	};
}
/**
* Maps what OpenCode reports about a session to a dashboard state. A session waiting on a
* question or a permission still counts as running, so those win.
* @param facts What the server says about the session.
* @returns `blocked` for a pending permission, `waiting` for a pending question, else working or done.
*/
function tabState(facts) {
	if (facts.hasPermission) return "blocked";
	if (facts.hasForm) return "waiting";
	return facts.running ? "working" : "done";
}
/**
* When a tab entered a state, as far as OpenCode says: working since it went busy, done since
* it went idle. A state with no known start (needs-you) reports `now`.
* @param state The tab's state.
* @param times The session's timestamps.
* @param now The current time.
* @returns Epoch milliseconds.
*/
function stateStartOf(state, times, now) {
	if (state === "working") return times.busy ?? now;
	if (state === "done") return times.idle ?? times.updated ?? now;
	return now;
}
// src/worker/opencode-source-service.ts
const run = promisify(execFile);
const API_TIMEOUT_MS = 8e3;
const API_MAX_BUFFER = 16777216;
/**
* Reads OpenCode's own state: the TUI's tab file, and its server through the `opencode` CLI,
* which knows where the server runs and how to authenticate.
* @returns The source over this machine's OpenCode.
*/
function createOpenCodeSource() {
	const stateHome = process.env.XDG_STATE_HOME || join(homedir(), ".local", "state");
	const configHome = process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
	return {
		async get(path) {
			const { stdout } = await run("opencode", [
				"api",
				"GET",
				path
			], {
				maxBuffer: API_MAX_BUFFER,
				timeout: API_TIMEOUT_MS
			});
			const body = JSON.parse(stdout);
			return typeof body === "object" && body !== null && "data" in body ? body.data : void 0;
		},
		async readConfig() {
			try {
				return await readFile(join(configHome, "opencode", "cli.json"), "utf8");
			} catch (error) {
				if (error.code === "ENOENT") return null;
				throw error;
			}
		},
		readTabs: () => readFile(join(stateHome, "opencode", "latest", "tui", "tabs.json"), "utf8")
	};
}
// src/worker/opencode-tabs-service.ts
const CONCURRENCY$1 = 4;
/**
* Orca reports one agent per terminal, so the tabs of OpenCode's TUI collapse into one row
* that follows the focused tab. This asks OpenCode itself for each tab.
* @param source Where OpenCode's tabs and server are read from.
* @returns The tab expander.
*/
function createOpenCodeTabs(source = createOpenCodeSource()) {
	const entered = /* @__PURE__ */ new Map();
	async function statusOf(tab, running) {
		const [times, hasPermission, hasForm] = await Promise.all([
			source.get(`/api/session/${tab.sessionId}`).then(parseSessionTimes),
			running ? source.get(`/api/session/${tab.sessionId}/permission`).then(hasPending) : false,
			running ? source.get(`/api/session/${tab.sessionId}/form`).then(hasPending) : false
		]);
		const state = tabState({
			hasForm,
			hasPermission,
			running
		});
		const previous = entered.get(tab.sessionId);
		const at = previous?.state === state ? previous.at : stateStartOf(state, times, Date.now());
		entered.set(tab.sessionId, {
			at,
			state
		});
		return {
			sessionId: tab.sessionId,
			state,
			stateStartedAt: at,
			title: tab.title
		};
	}
	return { async expand(workspace, rows) {
		const terminals = rows.filter((row) => row.agent === "opencode");
		const [terminal] = terminals;
		if (!terminal || terminals.length > 1) return [...rows];
		const tabs = parseTabs(await source.readTabs(), workspace.path);
		if (tabs.length < 2) return [...rows];
		const active = parseActiveIds(await source.get("/api/session/active"));
		const statuses = /* @__PURE__ */ new Map();
		await mapPool(tabs, CONCURRENCY$1, async (tab) => {
			statuses.set(tab.sessionId, await statusOf(tab, active.has(tab.sessionId)));
		});
		const ordered = tabs.flatMap((tab) => statuses.get(tab.sessionId) ?? []);
		return rows.flatMap((row) => row === terminal ? toTabRows(row, ordered) : [row]);
	} };
}
// src/worker/agent-collector-service.ts
const CONCURRENCY = 4;
/**
* Reads agents from the host and keeps the latest rows per workspace.
* @param orca The worker API.
* @param openCodeTabs Splits an OpenCode terminal into its tabs.
* @returns The collector handle.
*/
function createAgentCollector(orca, openCodeTabs = createOpenCodeTabs()) {
	const workspaces = /* @__PURE__ */ new Map();
	const rowsByWorkspace = /* @__PURE__ */ new Map();
	let truncated = false;
	async function expandTabs(workspace, rows) {
		try {
			return await openCodeTabs.expand(workspace, rows);
		} catch (error) {
			orca.log(`opencode tabs unavailable for ${workspace.id}: ${error.message}`);
			return rows;
		}
	}
	async function fetchWorkspace(workspace) {
		try {
			const { agents } = await orca.host.call("agents.list", { workspaceId: workspace.id });
			const rows = toRows(workspace, agents);
			rowsByWorkspace.set(workspace.id, await expandTabs(workspace, rows));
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
				path: workspace.path,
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
	orca.events.on("workspace.changed", ({ context }) => {
		if (context?.workspaceId) dirty.add(context.workspaceId);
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
// src/worker/opencode-keys.ts
const DEFAULT_LEADER = "ctrl+x";
const MAX_TAB_SHORTCUT = 10;
function isRecord(value) {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
/** The keys a keybind lists: undefined when the config does not set it, empty when it is disabled. */
function alternatives(binding) {
	if (binding === void 0) return;
	if (binding === false) return [];
	if (Array.isArray(binding)) return binding.flatMap((entry) => alternatives(entry) ?? []);
	const text = isRecord(binding) ? binding.key : binding;
	if (typeof text !== "string") return [];
	return text.split(",").map((key) => key.trim().toLowerCase()).filter((key) => key !== "" && key !== "none");
}
/** The byte a terminal sends for `ctrl+space` or `ctrl+<letter>`; other keys have no single byte. */
function controlByte(key) {
	if (key === "ctrl+space") return "\0";
	const letter = key === void 0 ? null : /^ctrl\+([a-z])$/.exec(key)?.[1];
	return letter ? String.fromCharCode(letter.charCodeAt(0) - 96) : null;
}
/**
* Builds the keystrokes that make OpenCode's TUI show its Nth session tab: the leader key
* followed by the digit, which is how `session.tab.select.N` is bound unless `cli.json` says
* otherwise. Gives up, rather than guessing, when the config moves that binding or sets a
* leader that is not a single control key.
* @param configText The text of OpenCode's `cli.json`, or null when there is none.
* @param position The tab's place in the strip, counting from 1.
* @returns The text to type into the terminal, or null when there is no safe way to do it.
*/
function tabSelectKeys(configText, position) {
	if (!Number.isInteger(position) || position < 1 || position > MAX_TAB_SHORTCUT) return null;
	let config = {};
	if (configText !== null) try {
		config = JSON.parse(configText);
	} catch {
		return null;
	}
	const keybinds = isRecord(config) && isRecord(config.keybinds) ? config.keybinds : {};
	const digit = position === MAX_TAB_SHORTCUT ? "0" : String(position);
	if (!(alternatives(keybinds[`session.tab.select.${position}`]) ?? [`<leader>${digit}`]).includes(`<leader>${digit}`)) return null;
	const leader = controlByte((alternatives(keybinds.leader) ?? [DEFAULT_LEADER])[0]);
	return leader === null ? null : `${leader}${digit}`;
}
// src/worker/opencode-tab-focus-service.ts
/**
* Makes OpenCode's TUI, running in a terminal, show one of its session tabs by typing the
* shortcut that selects it. Looks the tab up when called, so a tab moved since the last
* refresh is still the right one.
* @param source Where OpenCode's tab file and config are read from.
* @param send Types text into a terminal and says whether Orca accepted it.
* @param target The terminal running OpenCode and the session whose tab to show.
* @param target.terminalId The terminal to type into.
* @param target.sessionId The session to show.
* @returns Whether the keys were sent; false when the tab or its shortcut is unknown.
*/
async function selectOpenCodeTab(source, send, target) {
	const position = tabPosition(await source.readTabs(), target.sessionId);
	if (position === null) return false;
	const keys = tabSelectKeys(await source.readConfig(), position);
	return keys === null ? false : send(target.terminalId, keys);
}
// src/worker/focus-agent-service.ts
async function showTab(orca, source, terminalId, sessionId) {
	try {
		if (!await selectOpenCodeTab(source, async (id, text) => (await orca.host.call("terminal.sendText", {
			terminalId: id,
			text
		})).accepted, {
			sessionId,
			terminalId
		})) orca.log(`could not show OpenCode tab ${sessionId}: its place or shortcut is unknown`);
	} catch (error) {
		orca.log(`could not show OpenCode tab ${sessionId}: ${error.message}`);
	}
}
/**
* Shows an agent's terminal, or its workspace when it has no terminal or focusing it fails.
* For one tab of an OpenCode terminal it then switches the TUI to that tab.
* @param orca The worker API.
* @param target The terminal, workspace and, for an OpenCode tab, session of the agent.
* @param target.terminalId The terminal to focus, or null.
* @param target.workspaceId The workspace to open as a fallback.
* @param target.tabSessionId The OpenCode session whose tab to show, or null.
* @param source Where OpenCode's tab file and config are read from.
* @returns Whether Orca moved to it.
*/
async function focusAgent(orca, target, source) {
	if (target.terminalId) try {
		const result = await orca.host.call("terminal.focus", { terminalId: target.terminalId });
		if (result.focused && target.tabSessionId) await showTab(orca, source, target.terminalId, target.tabSessionId);
		return result;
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
	const source = createOpenCodeSource();
	orca.panels.handle("agents.focus", (target) => focusAgent(orca, target, source));
}
/** Stops the sync timers before Orca stops the worker. */
function deactivate() {
	sync?.dispose();
	sync = null;
}
export { deactivate, activate as default };
