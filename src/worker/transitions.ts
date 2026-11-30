import { groupOf } from '@/shared/agent-state';
import type { AgentRow, AgentState } from '@/shared/protocol';

export type Transitions = { attention: AgentRow[]; finished: AgentRow[] };

/**
 * Finds agents worth telling the person about, by comparing with the last snapshot.
 * @param previous State of each row key last time.
 * @param rows The rows now.
 * @returns Rows that now need the person, and rows that just finished.
 */
export function findTransitions(previous: ReadonlyMap<string, AgentState>, rows: readonly AgentRow[]): Transitions {
  const attention: AgentRow[] = [];
  const finished: AgentRow[] = [];
  for (const row of rows) {
    const before = previous.get(row.key);
    const wasAttention = before !== undefined && groupOf(before) === 'attention';
    if (groupOf(row.state) === 'attention' && !wasAttention) {
      attention.push(row);
    } else if (row.state === 'done' && before !== undefined && before !== 'done') {
      finished.push(row);
    }
  }
  return { attention, finished };
}
