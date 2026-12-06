import { Badge, Box, Callout, EmptyState, Heading, Image, List, ListItem, RelativeTime, Row, Skeleton, Stack, Tab, Tabs, Text, atom, env, plugin, read, set } from "orca";
import { jsx, jsxs } from "orca/jsx-runtime";
// src/panel/agent-presentation.ts
const GROUPS = [
	"attention",
	"running",
	"done"
];
const GROUP_TONE = {
	attention: "warning",
	done: "success",
	running: "accent"
};
const STATE_TONE = {
	blocked: "warning",
	done: "success",
	waiting: "warning",
	working: "accent"
};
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
// src/panel/filters.ts
const FILTERS = [
	"all",
	"attention",
	"running",
	"done"
];
/**
* Narrows an untyped value, such as a tab id, to a filter.
* @param value Anything a control reported.
* @returns The filter, or `all` when it is not one.
*/
function asFilter(value) {
	return FILTERS.find((filter) => filter === value) ?? "all";
}
/**
* Rows a filter shows.
* @param rows Sorted rows.
* @param filter The selected filter.
* @returns The rows in that group, or all of them.
*/
function filterRows(rows, filter) {
	return filter === "all" ? [...rows] : rows.filter((row) => groupOf(row.state) === filter);
}
// src/shared/project-groups.ts
const NO_PROJECT = "No project";
/**
* Clusters rows by project, keeping the order of the rows: a project sits where its first row
* does, so the most urgent rows stay on top.
* @param rows Rows in display order.
* @param noProject Label for rows without a project.
* @returns One group per project.
*/
function groupByProject(rows, noProject = NO_PROJECT) {
	const groups = /* @__PURE__ */ new Map();
	for (const row of rows) {
		const name = row.project?.trim() || noProject;
		const group = groups.get(name) ?? {
			name,
			rows: []
		};
		group.rows.push(row);
		groups.set(name, group);
	}
	return [...groups.values()];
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
/**
* Where a row runs: `workspace · branch`.
* @param row The row to describe.
* @returns The location line.
*/
function rowLocation(row) {
	return row.branch && row.branch !== row.workspaceName ? `${row.workspaceName} · ${row.branch}` : row.workspaceName;
}
// src/panel/panel-atoms.ts
const snapshotAtom = atom(null);
const failureAtom = atom(null);
/** Persisted so the panel reopens on the tab the person left it on. */
const filterAtom = atom("filter", "all", { persist: "plugin" });
// src/panel/focus-agent-action.ts
/**
* Asks the worker to show an agent's terminal; reports a failure in the panel.
* @param row The agent the person pressed.
* @param messages The panel's texts.
* @returns Resolves once the worker has answered.
*/
async function focusAgent(row, messages) {
	try {
		await plugin.request("agents.focus", {
			tabSessionId: row.tabSessionId,
			terminalId: row.terminalId,
			workspaceId: row.workspaceId
		});
		set(failureAtom, null);
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error);
		set(failureAtom, messages.couldNotOpen(rowTitle(row, messages.agentFallback), reason));
	}
}
// src/panel/components/agent-kind-component.tsx
/** Orca's smallest `Image` size is 48px, so the logo is sized by the box around it. */
const ICON_SIZE = 16;
const ICON_FILE = {
	claude: "claude",
	codex: "codex",
	copilot: "copilot",
	cursor: "cursor",
	gemini: "gemini",
	opencode: "opencode"
};
/**
* The agent kind: its logo when the plugin ships one, otherwise its name.
* @param props Component props.
* @param props.agent The agent kind Orca reported.
* @param props.fallback Label when Orca reported no kind.
* @returns The logo or the name.
*/
function AgentKind({ agent, fallback }) {
	const name = agent ?? fallback;
	const file = ICON_FILE[name.toLowerCase()];
	if (!file) return /* @__PURE__ */ jsx(Text, {
		muted: true,
		size: "xs",
		children: name
	});
	return /* @__PURE__ */ jsx(Box, {
		shrink: false,
		width: ICON_SIZE,
		children: /* @__PURE__ */ jsx(Image, {
			alt: name,
			size: "full",
			src: `assets/agents/${file}.png`
		})
	});
}
// src/panel/components/agent-list-item-component.tsx
/**
* One agent: title, location, then its state in the state's colour with the time in it and the
* agent kind; pressing it switches to it.
* @param props Component props.
* @param props.messages The panel's texts.
* @param props.row The agent to show.
* @returns The list item.
*/
function AgentListItem({ messages, row }) {
	const tone = STATE_TONE[row.state];
	return /* @__PURE__ */ jsx(ListItem, {
		description: rowLocation(row),
		onPress: () => focusAgent(row, messages),
		title: rowTitle(row, messages.agentFallback),
		children: /* @__PURE__ */ jsxs(Row, {
			align: "center",
			gap: "xs",
			children: [
				/* @__PURE__ */ jsxs(Text, {
					size: "xs",
					tone,
					weight: "semibold",
					children: [
						messages.states[row.state],
						" ",
						/* @__PURE__ */ jsx(RelativeTime, {
							at: row.stateStartedAt,
							format: row.state === "done" ? "long" : "duration",
							tone
						})
					]
				}),
				/* @__PURE__ */ jsx(Text, {
					muted: true,
					size: "xs",
					children: "·"
				}),
				/* @__PURE__ */ jsx(AgentKind, {
					agent: row.agent,
					fallback: messages.agentKindFallback
				})
			]
		})
	});
}
// src/panel/components/agent-group-section.tsx
/**
* The agents of one group: a header band in the group's colour with its count, then the rows
* on the plain surface. Renders nothing when the group is empty.
* @param props Component props.
* @param props.group The group the rows belong to.
* @param props.messages The panel's texts.
* @param props.rows The rows to list.
* @returns The section, or null.
*/
function AgentGroup({ group, messages, rows }) {
	if (rows.length === 0) return null;
	const tone = GROUP_TONE[group];
	const title = messages.groups[group];
	return /* @__PURE__ */ jsxs(Stack, {
		gap: "xs",
		children: [/* @__PURE__ */ jsx(Box, {
			background: tone,
			paddingX: "sm",
			paddingY: "xs",
			radius: "sm",
			children: /* @__PURE__ */ jsxs(Row, {
				align: "center",
				justify: "between",
				children: [/* @__PURE__ */ jsx(Text, {
					size: "sm",
					tone,
					weight: "semibold",
					children: title
				}), /* @__PURE__ */ jsx(Badge, {
					tone,
					children: rows.length
				})]
			})
		}), groupByProject(rows, messages.noProject).map((project) => /* @__PURE__ */ jsxs(Stack, {
			gap: "none",
			children: [/* @__PURE__ */ jsx(Box, {
				paddingX: "sm",
				paddingY: "xs",
				children: /* @__PURE__ */ jsx(Text, {
					muted: true,
					size: "xs",
					weight: "semibold",
					children: project.name
				})
			}), /* @__PURE__ */ jsx(List, {
				label: messages.listLabel(title, project.name),
				children: project.rows.map((row) => /* @__PURE__ */ jsx(AgentListItem, {
					messages,
					row
				}, row.key))
			})]
		}, project.name))]
	});
}
// src/panel/components/agents-content-section.tsx
/**
* The body of the selected tab: a placeholder while loading, an empty state, or the groups.
* @param props Component props.
* @param props.data The latest snapshot, or null while loading.
* @param props.messages The panel's texts.
* @param props.selected The selected filter.
* @returns The tab content.
*/
function AgentsContent({ data, messages, selected }) {
	if (data === null) return /* @__PURE__ */ jsx(Skeleton, {
		label: messages.loadingAgents,
		lines: 3,
		shape: "text"
	});
	const rows = filterRows(data.rows, selected);
	if (rows.length === 0) {
		const empty = data.rows.length === 0 ? messages.emptyNoAgents : messages.emptyNoMatch;
		return /* @__PURE__ */ jsx(EmptyState, {
			description: empty.description,
			icon: data.rows.length === 0 ? "bot" : "check",
			title: empty.title
		});
	}
	return /* @__PURE__ */ jsx(Stack, {
		gap: "md",
		children: GROUPS.map((group) => /* @__PURE__ */ jsx(AgentGroup, {
			group,
			messages,
			rows: rows.filter((row) => groupOf(row.state) === group)
		}, group))
	});
}
// src/panel/components/panel-header-section.tsx
/**
* The panel title over a one-line summary: what needs the person, then what runs and is done.
* @param props Component props.
* @param props.counts Agent counts per group.
* @param props.messages The panel's texts.
* @returns The header.
*/
function PanelHeader({ counts, messages }) {
	const rest = [counts.running > 0 ? messages.runningCount(counts.running) : null, counts.done > 0 ? messages.doneCount(counts.done) : null].filter(Boolean).join(" · ");
	return /* @__PURE__ */ jsxs(Stack, {
		gap: "none",
		children: [/* @__PURE__ */ jsx(Heading, {
			level: 3,
			children: "pod"
		}), counts.total === 0 ? /* @__PURE__ */ jsx(Text, {
			muted: true,
			size: "xs",
			children: messages.noAgentsYet
		}) : /* @__PURE__ */ jsxs(Row, {
			gap: "xs",
			wrap: true,
			children: [counts.attention > 0 ? /* @__PURE__ */ jsx(Text, {
				size: "xs",
				tone: "warning",
				weight: "semibold",
				children: messages.needYouCount(counts.attention)
			}) : /* @__PURE__ */ jsx(Text, {
				size: "xs",
				tone: "success",
				weight: "semibold",
				children: messages.allClear
			}), rest ? /* @__PURE__ */ jsxs(Text, {
				muted: true,
				size: "xs",
				children: ["· ", rest]
			}) : null]
		})]
	});
}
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
// src/panel/panel-setup.ts
/**
* Runs once before the first render: loads the snapshot and follows the worker's pushes.
* What it pushes to `subscriptions` ends with the panel.
* @param ctx The panel context Orca passes in.
*/
function setup(ctx) {
	ctx.subscriptions.push(plugin.on("agents.changed", (next) => set(snapshotAtom, next)));
	const loadSnapshot = () => plugin.request("agents.snapshot").then((next) => set(snapshotAtom, next), (error) => {
		const reason = error instanceof Error ? error.message : String(error);
		set(failureAtom, messagesFor(env.locale).couldNotLoadAgents(reason));
	});
	plugin.request("ui.locale", { locale: env.locale }).catch(() => void 0).then(loadSnapshot);
}
// src/panel/panel-page.tsx
/**
* The pod panel: title and summary, notices, filter tabs and the agent groups.
* @returns The panel tree.
*/
function Panel() {
	const data = read(snapshotAtom);
	const selected = read(filterAtom);
	const error = read(failureAtom);
	const messages = messagesFor(env.locale);
	const tab = (value, label) => /* @__PURE__ */ jsx(Tab, {
		label,
		value,
		children: selected === value ? /* @__PURE__ */ jsx(AgentsContent, {
			data,
			messages,
			selected
		}) : null
	}, value);
	return /* @__PURE__ */ jsxs(Stack, {
		gap: "md",
		children: [
			/* @__PURE__ */ jsx(PanelHeader, {
				counts: countRows(data?.rows ?? []),
				messages
			}),
			error ? /* @__PURE__ */ jsx(Callout, {
				tone: "danger",
				children: error
			}) : null,
			data?.truncated ? /* @__PURE__ */ jsx(Callout, {
				tone: "warning",
				children: messages.truncatedList
			}) : null,
			/* @__PURE__ */ jsxs(Tabs, {
				label: messages.filterAgents,
				onChange: (value) => set(filterAtom, asFilter(value)),
				value: selected,
				children: [
					tab("all", messages.allFilter),
					tab("attention", messages.groups.attention),
					tab("running", messages.groups.running),
					tab("done", messages.groups.done)
				]
			})
		]
	});
}
export { Panel as default, setup };
