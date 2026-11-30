import { Badge, Box, Callout, EmptyState, Heading, Image, List, ListItem, RelativeTime, Row, Skeleton, Stack, Tab, Tabs, Text, atom, plugin, read, set } from "orca";
import { jsx, jsxs } from "orca/jsx-runtime";
// src/panel/agent-presentation.ts
const GROUPS = [
	"attention",
	"running",
	"done"
];
const GROUP_TITLE = {
	attention: "Needs you",
	done: "Done",
	running: "Running"
};
const GROUP_TONE = {
	attention: "warning",
	done: "success",
	running: "accent"
};
const STATE_LABEL = {
	blocked: "Blocked",
	done: "Finished",
	waiting: "Waiting",
	working: "Working"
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
/**
* Clusters rows by project, keeping the order of the rows: a project sits where its first row
* does, so the most urgent rows stay on top.
* @param rows Rows in display order.
* @returns One group per project.
*/
function groupByProject(rows) {
	const groups = /* @__PURE__ */ new Map();
	for (const row of rows) {
		const name = row.project?.trim() || "No project";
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
* @returns A non-empty label.
*/
function rowTitle(row) {
	return row.title?.trim() || row.task?.trim() || row.agent || "Agent";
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
* @returns Resolves once the worker has answered.
*/
async function focusAgent(row) {
	try {
		await plugin.request("agents.focus", {
			tabSessionId: row.tabSessionId,
			terminalId: row.terminalId,
			workspaceId: row.workspaceId
		});
		set(failureAtom, null);
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error);
		set(failureAtom, `Could not open ${rowTitle(row)}: ${reason}`);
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
* @returns The logo or the name.
*/
function AgentKind({ agent }) {
	const name = agent ?? "agent";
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
* @param props.row The agent to show.
* @returns The list item.
*/
function AgentListItem({ row }) {
	const tone = STATE_TONE[row.state];
	return /* @__PURE__ */ jsx(ListItem, {
		description: rowLocation(row),
		onPress: () => focusAgent(row),
		title: rowTitle(row),
		children: /* @__PURE__ */ jsxs(Row, {
			align: "center",
			gap: "xs",
			children: [
				/* @__PURE__ */ jsxs(Text, {
					size: "xs",
					tone,
					weight: "semibold",
					children: [
						STATE_LABEL[row.state],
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
				/* @__PURE__ */ jsx(AgentKind, { agent: row.agent })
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
* @param props.rows The rows to list.
* @returns The section, or null.
*/
function AgentGroup({ group, rows }) {
	if (rows.length === 0) return null;
	const tone = GROUP_TONE[group];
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
					children: GROUP_TITLE[group]
				}), /* @__PURE__ */ jsx(Badge, {
					tone,
					children: rows.length
				})]
			})
		}), groupByProject(rows).map((project) => /* @__PURE__ */ jsxs(Stack, {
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
				label: `${GROUP_TITLE[group]} · ${project.name}`,
				children: project.rows.map((row) => /* @__PURE__ */ jsx(AgentListItem, { row }, row.key))
			})]
		}, project.name))]
	});
}
// src/panel/components/agents-content-section.tsx
/**
* The body of the selected tab: a placeholder while loading, an empty state, or the groups.
* @param props Component props.
* @param props.data The latest snapshot, or null while loading.
* @param props.selected The selected filter.
* @returns The tab content.
*/
function AgentsContent({ data, selected }) {
	if (data === null) return /* @__PURE__ */ jsx(Skeleton, {
		label: "Loading agents",
		lines: 3,
		shape: "text"
	});
	const rows = filterRows(data.rows, selected);
	if (rows.length === 0) {
		const none = data.rows.length === 0;
		return /* @__PURE__ */ jsx(EmptyState, {
			description: none ? "Start an agent in any workspace and it shows up here." : "No agent is in this state right now.",
			icon: none ? "bot" : "check",
			title: none ? "No agents running" : "Nothing here"
		});
	}
	return /* @__PURE__ */ jsx(Stack, {
		gap: "md",
		children: GROUPS.map((group) => /* @__PURE__ */ jsx(AgentGroup, {
			group,
			rows: rows.filter((row) => groupOf(row.state) === group)
		}, group))
	});
}
// src/panel/components/panel-header-section.tsx
/**
* The panel title over a one-line summary: what needs the person, then what runs and is done.
* @param props Component props.
* @param props.counts Agent counts per group.
* @returns The header.
*/
function PanelHeader({ counts }) {
	const rest = [counts.running > 0 ? `${counts.running} running` : null, counts.done > 0 ? `${counts.done} done` : null].filter(Boolean).join(" · ");
	return /* @__PURE__ */ jsxs(Stack, {
		gap: "none",
		children: [/* @__PURE__ */ jsx(Heading, {
			level: 3,
			children: "pod"
		}), counts.total === 0 ? /* @__PURE__ */ jsx(Text, {
			muted: true,
			size: "xs",
			children: "No agents yet"
		}) : /* @__PURE__ */ jsxs(Row, {
			gap: "xs",
			wrap: true,
			children: [counts.attention > 0 ? /* @__PURE__ */ jsxs(Text, {
				size: "xs",
				tone: "warning",
				weight: "semibold",
				children: [counts.attention, " need you"]
			}) : /* @__PURE__ */ jsx(Text, {
				size: "xs",
				tone: "success",
				weight: "semibold",
				children: "All clear"
			}), rest ? /* @__PURE__ */ jsxs(Text, {
				muted: true,
				size: "xs",
				children: ["· ", rest]
			}) : null]
		})]
	});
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
	plugin.request("agents.snapshot").then((next) => set(snapshotAtom, next), (error) => {
		const reason = error instanceof Error ? error.message : String(error);
		set(failureAtom, `Could not load agents: ${reason}`);
	});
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
	const tab = (value, label) => /* @__PURE__ */ jsx(Tab, {
		label,
		value,
		children: selected === value ? /* @__PURE__ */ jsx(AgentsContent, {
			data,
			selected
		}) : null
	}, value);
	return /* @__PURE__ */ jsxs(Stack, {
		gap: "md",
		children: [
			/* @__PURE__ */ jsx(PanelHeader, { counts: countRows(data?.rows ?? []) }),
			error ? /* @__PURE__ */ jsx(Callout, {
				tone: "danger",
				children: error
			}) : null,
			data?.truncated ? /* @__PURE__ */ jsx(Callout, {
				tone: "warning",
				children: "Orca cut its workspace list short, so some agents may be missing."
			}) : null,
			/* @__PURE__ */ jsxs(Tabs, {
				label: "Filter agents",
				onChange: (value) => set(filterAtom, asFilter(value)),
				value: selected,
				children: [
					tab("all", "All"),
					tab("attention", "Needs you"),
					tab("running", "Running"),
					tab("done", "Done")
				]
			})
		]
	});
}
export { Panel as default, setup };
