import type { OrcaWorkerApi } from 'orca/worker';

import type { Messages } from '@/shared/messages';
import type { AgentRow, AgentState } from '@/shared/protocol';
import { rowTitle } from '@/shared/row-format';

import { findTransitions } from './transitions';

export type Notifier = (rows: readonly AgentRow[], messages: Messages) => Promise<void>;

function describe(rows: readonly AgentRow[], messages: Messages): string {
  return rows.map((row) => rowTitle(row, messages.agentFallback)).join(', ');
}

async function show(orca: OrcaWorkerApi, rows: readonly AgentRow[], title: string, messages: Messages): Promise<void> {
  const [first] = rows;
  if (!first) {
    return;
  }
  const body = messages.notifications.body(rows.length === 1 ? first.workspaceName : null, describe(rows, messages));
  await orca.host.call('notifications.show', { body, title });
}

/**
 * Builds a notifier that remembers each agent's last state and tells the person when one
 * needs them or finishes, as the plugin settings allow. The first call only records state.
 * @param orca The worker API.
 * @returns A function to call with the rows and texts after every refresh.
 */
export function createNotifier(orca: OrcaWorkerApi): Notifier {
  let lastStates: Map<string, AgentState> | null = null;

  return async (rows, messages) => {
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
      await show(orca, attention, messages.notifications.needsYouTitle(attention.length), messages);
    }
    if (finished.length > 0 && settings.notifyDone === true) {
      await show(orca, finished, messages.notifications.finishedTitle(finished.length), messages);
    }
  };
}
