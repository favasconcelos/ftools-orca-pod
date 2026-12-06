import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
// src/shared/locale.ts
/**
* Picks the text table for a locale Orca reports, by its language subtag.
* @param tag Orca's BCP-47 UI language, such as `pt-BR`, `es-ES` or `ko-KR`.
* @returns A shipped locale; English when the language has no table.
*/
function resolveLocale(tag) {
	switch (tag?.trim().toLowerCase().split(/[-_]/)[0]) {
		case "es": return "es-ES";
		case "ko": return "ko-KR";
		case "pt": return "pt-BR";
		default: return "en";
	}
}
// src/shared/messages.ts
const MESSAGES = {
	en: {
		agentFallback: "Agent",
		agentKindFallback: "agent",
		allClear: "All clear",
		allFilter: "All",
		couldNotLoadAgents: (reason) => `Could not load agents: ${reason}`,
		couldNotOpen: (title, reason) => `Could not open ${title}: ${reason}`,
		doneCount: (count) => `${count} done`,
		emptyNoAgents: {
			description: "Start an agent in any workspace and it shows up here.",
			title: "No agents running"
		},
		emptyNoMatch: {
			description: "No agent is in this state right now.",
			title: "Nothing here"
		},
		filterAgents: "Filter agents",
		groups: {
			attention: "Needs you",
			done: "Done",
			running: "Running"
		},
		listLabel: (group, project) => `${group} · ${project}`,
		loadingAgents: "Loading agents",
		needYouCount: (count) => `${count} need you`,
		noAgentsYet: "No agents yet",
		noProject: "No project",
		notifications: {
			body: (workspace, titles) => workspace ? `${workspace}: ${titles}` : titles,
			finishedTitle: (count) => count === 1 ? "An agent finished" : `${count} agents finished`,
			needsYouTitle: (count) => count === 1 ? "An agent needs you" : `${count} agents need you`
		},
		runningCount: (count) => `${count} running`,
		states: {
			blocked: "Blocked",
			done: "Finished",
			waiting: "Waiting",
			working: "Working"
		},
		statusBar: {
			done: (count) => `${count} done`,
			needYou: (count) => `${count} need you`,
			noAgents: "No agents",
			running: (count) => `${count} running`,
			tooltip: ({ attention, done, running }) => `${attention} need you · ${running} running · ${done} done`
		},
		truncatedList: "Orca cut its workspace list short, so some agents may be missing."
	},
	"es-ES": {
		agentFallback: "Agente",
		agentKindFallback: "agente",
		allClear: "Todo en orden",
		allFilter: "Todos",
		couldNotLoadAgents: (reason) => `No se pudieron cargar los agentes: ${reason}`,
		couldNotOpen: (title, reason) => `No se pudo abrir ${title}: ${reason}`,
		doneCount: (count) => `${count} ${count === 1 ? "finalizado" : "finalizados"}`,
		emptyNoAgents: {
			description: "Inicia un agente en cualquier espacio de trabajo y aparecerá aquí.",
			title: "No hay agentes en ejecución"
		},
		emptyNoMatch: {
			description: "Ningún agente está en este estado ahora mismo.",
			title: "No hay nada aquí"
		},
		filterAgents: "Filtrar agentes",
		groups: {
			attention: "Te necesita",
			done: "Finalizados",
			running: "En ejecución"
		},
		listLabel: (group, project) => `${group} · ${project}`,
		loadingAgents: "Cargando agentes",
		needYouCount: (count) => `${count} ${count === 1 ? "te necesita" : "te necesitan"}`,
		noAgentsYet: "Aún no hay agentes",
		noProject: "Sin proyecto",
		notifications: {
			body: (workspace, titles) => workspace ? `${workspace}: ${titles}` : titles,
			finishedTitle: (count) => count === 1 ? "Un agente ha terminado" : `${count} agentes han terminado`,
			needsYouTitle: (count) => count === 1 ? "Un agente te necesita" : `${count} agentes te necesitan`
		},
		runningCount: (count) => `${count} en ejecución`,
		states: {
			blocked: "Bloqueado",
			done: "Finalizado",
			waiting: "Esperando",
			working: "Trabajando"
		},
		statusBar: {
			done: (count) => `${count} ${count === 1 ? "finalizado" : "finalizados"}`,
			needYou: (count) => `${count} ${count === 1 ? "te necesita" : "te necesitan"}`,
			noAgents: "Ningún agente",
			running: (count) => `${count} en ejecución`,
			tooltip: ({ attention, done, running }) => `${attention} ${attention === 1 ? "te necesita" : "te necesitan"} · ${running} en ejecución · ${done} ${done === 1 ? "finalizado" : "finalizados"}`
		},
		truncatedList: "Orca acortó la lista de espacios de trabajo, así que puede que falten agentes."
	},
	"ko-KR": {
		agentFallback: "에이전트",
		agentKindFallback: "에이전트",
		allClear: "모두 정상",
		allFilter: "전체",
		couldNotLoadAgents: (reason) => `에이전트를 불러오지 못했습니다: ${reason}`,
		couldNotOpen: (title, reason) => `${title}을(를) 열지 못했습니다: ${reason}`,
		doneCount: (count) => `${count}개 완료`,
		emptyNoAgents: {
			description: "워크스페이스에서 에이전트를 시작하면 여기에 표시됩니다.",
			title: "실행 중인 에이전트 없음"
		},
		emptyNoMatch: {
			description: "현재 이 상태인 에이전트가 없습니다.",
			title: "표시할 항목 없음"
		},
		filterAgents: "에이전트 필터",
		groups: {
			attention: "확인 필요",
			done: "완료",
			running: "실행 중"
		},
		listLabel: (group, project) => `${group} · ${project}`,
		loadingAgents: "에이전트 불러오는 중",
		needYouCount: (count) => `${count}개 확인 필요`,
		noAgentsYet: "아직 에이전트 없음",
		noProject: "프로젝트 없음",
		notifications: {
			body: (workspace, titles) => workspace ? `${workspace}: ${titles}` : titles,
			finishedTitle: (count) => count === 1 ? "에이전트 하나가 완료되었습니다" : `에이전트 ${count}개가 완료되었습니다`,
			needsYouTitle: (count) => count === 1 ? "에이전트 하나가 확인을 기다립니다" : `에이전트 ${count}개가 확인을 기다립니다`
		},
		runningCount: (count) => `${count}개 실행 중`,
		states: {
			blocked: "차단됨",
			done: "완료됨",
			waiting: "대기 중",
			working: "작업 중"
		},
		statusBar: {
			done: (count) => `${count}개 완료`,
			needYou: (count) => `${count}개 확인 필요`,
			noAgents: "에이전트 없음",
			running: (count) => `${count}개 실행 중`,
			tooltip: ({ attention, done, running }) => `${attention}개 확인 필요 · ${running}개 실행 중 · ${done}개 완료`
		},
		truncatedList: "Orca가 워크스페이스 목록을 줄여 일부 에이전트가 표시되지 않았을 수 있습니다."
	},
	"pt-BR": {
		agentFallback: "Agente",
		agentKindFallback: "agente",
		allClear: "Tudo em dia",
		allFilter: "Todos",
		couldNotLoadAgents: (reason) => `Não foi possível carregar os agentes: ${reason}`,
		couldNotOpen: (title, reason) => `Não foi possível abrir ${title}: ${reason}`,
		doneCount: (count) => `${count} ${count === 1 ? "concluído" : "concluídos"}`,
		emptyNoAgents: {
			description: "Inicie um agente em qualquer espaço de trabalho e ele aparecerá aqui.",
			title: "Nenhum agente em execução"
		},
		emptyNoMatch: {
			description: "Nenhum agente está neste estado no momento.",
			title: "Nada aqui"
		},
		filterAgents: "Filtrar agentes",
		groups: {
			attention: "Precisa de você",
			done: "Concluídos",
			running: "Em execução"
		},
		listLabel: (group, project) => `${group} · ${project}`,
		loadingAgents: "Carregando agentes",
		needYouCount: (count) => `${count} ${count === 1 ? "precisa" : "precisam"} de você`,
		noAgentsYet: "Nenhum agente ainda",
		noProject: "Sem projeto",
		notifications: {
			body: (workspace, titles) => workspace ? `${workspace}: ${titles}` : titles,
			finishedTitle: (count) => count === 1 ? "Um agente finalizou" : `${count} agentes finalizaram`,
			needsYouTitle: (count) => count === 1 ? "Um agente precisa de você" : `${count} agentes precisam de você`
		},
		runningCount: (count) => `${count} em execução`,
		states: {
			blocked: "Bloqueado",
			done: "Finalizado",
			waiting: "Aguardando",
			working: "Trabalhando"
		},
		statusBar: {
			done: (count) => `${count} ${count === 1 ? "concluído" : "concluídos"}`,
			needYou: (count) => `${count} ${count === 1 ? "precisa" : "precisam"} de você`,
			noAgents: "Nenhum agente",
			running: (count) => `${count} em execução`,
			tooltip: ({ attention, done, running }) => `${attention} ${attention === 1 ? "precisa" : "precisam"} de você · ${running} em execução · ${done} ${done === 1 ? "concluído" : "concluídos"}`
		},
		truncatedList: "O Orca encurtou a lista de espaços de trabalho, então alguns agentes podem estar faltando."
	}
};
/**
* The texts for Orca's UI language, falling back to English.
* @param tag Orca's BCP-47 UI language.
* @returns The matching text table.
*/
function messagesFor(tag) {
	return MESSAGES[resolveLocale(tag)];
}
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
* @param fallback Label when the row has no title, task or agent kind.
* @returns A non-empty label.
*/
function rowTitle(row, fallback = "Agent") {
	return row.title?.trim() || row.task?.trim() || row.agent || fallback;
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
function describe(rows, messages) {
	return rows.map((row) => rowTitle(row, messages.agentFallback)).join(", ");
}
async function show(orca, rows, title, messages) {
	const [first] = rows;
	if (!first) return;
	const body = messages.notifications.body(rows.length === 1 ? first.workspaceName : null, describe(rows, messages));
	await orca.host.call("notifications.show", {
		body,
		title
	});
}
/**
* Builds a notifier that remembers each agent's last state and tells the person when one
* needs them or finishes, as the plugin settings allow. The first call only records state.
* @param orca The worker API.
* @returns A function to call with the rows and texts after every refresh.
*/
function createNotifier(orca) {
	let lastStates = null;
	return async (rows, messages) => {
		const previous = lastStates;
		lastStates = new Map(rows.map((row) => [row.key, row.state]));
		if (!previous) return;
		const { attention, finished } = findTransitions(previous, rows);
		if (attention.length === 0 && finished.length === 0) return;
		const settings = await orca.settings.get();
		if (attention.length > 0 && settings.notifyAttention !== false) await show(orca, attention, messages.notifications.needsYouTitle(attention.length), messages);
		if (finished.length > 0 && settings.notifyDone === true) await show(orca, finished, messages.notifications.finishedTitle(finished.length), messages);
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
* @param messages The worker's texts.
* @returns Resolves once the host has applied the update.
*/
async function updateStatusBar(orca, rows, messages) {
	const counts = countRows(rows);
	const tooltip = messages.statusBar.tooltip(counts);
	const id = "summary";
	if (counts.total === 0) await orca.host.call("statusBar.update", {
		icon: "agent",
		id,
		text: messages.statusBar.noAgents,
		tone: "neutral",
		tooltip
	});
	else if (counts.attention > 0) await orca.host.call("statusBar.update", {
		icon: "warning",
		id,
		text: messages.statusBar.needYou(counts.attention),
		tone: "warning",
		tooltip
	});
	else if (counts.running > 0) await orca.host.call("statusBar.update", {
		icon: "activity",
		id,
		text: messages.statusBar.running(counts.running),
		tone: "accent",
		tooltip
	});
	else await orca.host.call("statusBar.update", {
		icon: "check",
		id,
		text: messages.statusBar.done(counts.done),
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
	let messages = messagesFor(void 0);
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
		const results = await Promise.allSettled([notify(rows, messages), updateStatusBar(orca, rows, messages)]);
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
		setLocale(locale) {
			messages = messagesFor(locale);
			if (loaded) updateStatusBar(orca, snapshot.rows, messages).catch((error) => {
				orca.log(`status bar update failed: ${String(error)}`);
			});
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
	orca.panels.handle("ui.locale", ({ locale }) => {
		current.setLocale(locale);
		return { ok: true };
	});
	const source = createOpenCodeSource();
	orca.panels.handle("agents.focus", (target) => focusAgent(orca, target, source));
}
/** Stops the sync timers before Orca stops the worker. */
function deactivate() {
	sync?.dispose();
	sync = null;
}
export { deactivate, activate as default };
