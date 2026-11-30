import type { AgentRow } from './protocol';

export type ProjectGroup = { name: string; rows: AgentRow[] };

export const NO_PROJECT = 'No project';

/**
 * Clusters rows by project, keeping the order of the rows: a project sits where its first row
 * does, so the most urgent rows stay on top.
 * @param rows Rows in display order.
 * @returns One group per project.
 */
export function groupByProject(rows: readonly AgentRow[]): ProjectGroup[] {
  const groups = new Map<string, ProjectGroup>();
  for (const row of rows) {
    const name = row.project?.trim() || NO_PROJECT;
    const group = groups.get(name) ?? { name, rows: [] };
    group.rows.push(row);
    groups.set(name, group);
  }
  return [...groups.values()];
}
