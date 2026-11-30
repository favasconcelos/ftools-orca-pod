import type { OrcaWorkerApi } from 'orca/worker';

import type { AgentRow, AgentState } from '@/shared/protocol';
import { rowTitle } from '@/shared/row-format';

import { findTransitions } from './transitions';

export type Notifier = (rows: readonly AgentRow[]) => Promise<void>;

function describe(rows: readonly AgentRow[]): string {
  return rows.map(rowTitle).join(', ');
}

async function show(orca: OrcaWorkerApi, rows: readonly AgentRow[], single: string, many: string): Promise<void> {
  const [first] = rows;
  if (!first) {
    return;
  }
  const one = rows.length === 1;
  await orca.host.call('notifications.show', {
    body: one ? `${first.workspaceName}: ${describe(rows)}` : describe(rows),
    title: one ? single : `${rows.length} ${many}`,
  });
}

/**
 * Builds a notifier that remembers each agent's last state and tells the person when one
 * needs them or finishes, as the plugin settings allow. The first call only records state.
 * @param orca The worker API.
 * @returns A function to call with the rows after every refresh.
 */
export function createNotifier(orca: OrcaWorkerApi): Notifier {
  let lastStates: Map<string, AgentState> | null = null;

  return async (rows) => {
    const previous = lastStates;
    lastStates = new Map(rows.map((row) => [row.key, row.state]));
    if (!previous) {
      return;
    }
    const { attention, finished } = findTransitions(previous, rows);
    if (attention.length === 0 && finished.length === 0) {
      return;
    }
    const settings = await orca.settings.get();
    if (attention.length > 0 && settings.notifyAttention !== false) {
      await show(orca, attention, 'An agent needs you', 'agents need you');
    }
    if (finished.length > 0 && settings.notifyDone === true) {
      await show(orca, finished, 'An agent finished', 'agents finished');
    }
  };
}
