import { groupOf } from './agent-state';
import type { AgentRow } from './protocol';

export type Counts = { attention: number; running: number; done: number; total: number };

/**
 * Counts rows per dashboard group.
 * @param rows Rows to count.
 * @returns The count of each group and the total.
 */
export function countRows(rows: readonly AgentRow[]): Counts {
  const counts: Counts = { attention: 0, done: 0, running: 0, total: rows.length };
  for (const row of rows) {
    counts[groupOf(row.state)] += 1;
  }
  return counts;
}
