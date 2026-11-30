import { groupOf } from '@/shared/agent-state';
import type { AgentRow, AgentState } from '@/shared/protocol';

import type { RawAgent, WorkspaceMeta } from './types';

/**
 * Joins one workspace's agents with the workspace and gives each a unique key.
 * @param workspace The workspace the agents run in.
 * @param agents What `agents.list` answered for it.
 * @returns One row per agent.
 */
export function toRows(workspace: WorkspaceMeta, agents: readonly RawAgent[]): AgentRow[] {
  const seen = new Set<string>();
  return agents.map((agent, index) => {
    let key = `${workspace.id}:${agent.terminalId ?? agent.sessionId ?? `#${index}`}`;
    while (seen.has(key)) {
      key += '+';
    }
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
      workspaceName: workspace.name,
    };
  });
}

export type TabStatus = { sessionId: string; title: string; state: AgentState; stateStartedAt: number };

/**
 * Splits one terminal row into a row per OpenCode tab. The tabs share the terminal, so
 * pressing any of them focuses it.
 * @param row The row Orca reported for the terminal.
 * @param tabs The status of each tab, in tab order.
 * @returns One row per tab, keyed by session.
 */
export function toTabRows(row: AgentRow, tabs: readonly TabStatus[]): AgentRow[] {
  return tabs.map((tab) => ({
    ...row,
    key: `${row.key}#${tab.sessionId}`,
    state: tab.state,
    stateStartedAt: tab.stateStartedAt,
    tabSessionId: tab.sessionId,
    task: null,
    title: tab.title || row.title,
  }));
}

const GROUP_ORDER = { attention: 0, done: 2, running: 1 } as const;

/**
 * Orders rows: needs-you first, then running, then done; longest-waiting first, except done
 * which lists the newest first.
 * @param rows Rows in any order.
 * @returns A new sorted array.
 */
export function sortRows(rows: readonly AgentRow[]): AgentRow[] {
  return [...rows].sort((a, b) => {
    const groupA = groupOf(a.state);
    const groupB = groupOf(b.state);
    if (groupA !== groupB) {
      return GROUP_ORDER[groupA] - GROUP_ORDER[groupB];
    }
    const byTime = groupA === 'done' ? b.stateStartedAt - a.stateStartedAt : a.stateStartedAt - b.stateStartedAt;
    return byTime || a.workspaceName.localeCompare(b.workspaceName) || a.key.localeCompare(b.key);
  });
}
