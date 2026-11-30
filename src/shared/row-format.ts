import type { AgentRow } from './protocol';

/**
 * Display name of a row: the agent's title, else its task, else its kind.
 * @param row The row to name.
 * @returns A non-empty label.
 */
export function rowTitle(row: AgentRow): string {
  return row.title?.trim() || row.task?.trim() || row.agent || 'Agent';
}

/**
 * Where a row runs: `workspace · branch`.
 * @param row The row to describe.
 * @returns The location line.
 */
export function rowLocation(row: AgentRow): string {
  return row.branch && row.branch !== row.workspaceName ? `${row.workspaceName} · ${row.branch}` : row.workspaceName;
}
