import type { AgentRow, AgentState } from '@/shared/protocol';
import type { WorkspaceMeta } from '@/worker/types';

export const WORKSPACE: WorkspaceMeta = {
  branch: 'feat/x',
  id: 'w1',
  name: 'api',
  path: '/work/api',
  project: 'shop',
};

/**
 * Builds a row for tests; `key` doubles as the terminal id and title.
 * @param key Identifies the row.
 * @param state The agent state.
 * @param at When the state started.
 * @returns A complete row.
 */
export function makeRow(key: string, state: AgentState, at: number): AgentRow {
  return {
    agent: 'claude',
    branch: WORKSPACE.branch,
    key: `w1:${key}`,
    project: WORKSPACE.project,
    state,
    stateStartedAt: at,
    tabSessionId: null,
    task: null,
    terminalId: key,
    title: key,
    workspaceId: WORKSPACE.id,
    workspaceName: WORKSPACE.name,
  };
}
