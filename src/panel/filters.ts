import { type Group, groupOf } from '@/shared/agent-state';
import type { AgentRow } from '@/shared/protocol';

export type Filter = 'all' | Group;

export const FILTERS: readonly Filter[] = ['all', 'attention', 'running', 'done'];

/**
 * Narrows an untyped value, such as a tab id, to a filter.
 * @param value Anything a control reported.
 * @returns The filter, or `all` when it is not one.
 */
export function asFilter(value: unknown): Filter {
  return FILTERS.find((filter) => filter === value) ?? 'all';
}

/**
 * Rows a filter shows.
 * @param rows Sorted rows.
 * @param filter The selected filter.
 * @returns The rows in that group, or all of them.
 */
export function filterRows(rows: readonly AgentRow[], filter: Filter): AgentRow[] {
  return filter === 'all' ? [...rows] : rows.filter((row) => groupOf(row.state) === filter);
}
