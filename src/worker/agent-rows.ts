import { groupOf } from '@/shared/agent-state';
import type { AgentRow } from '@/shared/protocol';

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
      task: agent.task?.title ?? null,
      terminalId: agent.terminalId,
      title: agent.title,
      workspaceId: workspace.id,
      workspaceName: workspace.name,
    };
  });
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
