import type { OrcaWorkerApi } from 'orca/worker';

import type { Messages } from '@/shared/messages';
import type { AgentRow } from '@/shared/protocol';
import { countRows } from '@/shared/row-counts';

/**
 * Writes the dashboard counts to the plugin's `summary` status bar item.
 * @param orca The worker API.
 * @param rows Every agent row.
 * @param messages The worker's texts.
 * @returns Resolves once the host has applied the update.
 */
export async function updateStatusBar(orca: OrcaWorkerApi, rows: readonly AgentRow[], messages: Messages): Promise<void> {
  const counts = countRows(rows);
  const tooltip = messages.statusBar.tooltip(counts);
  const id = 'summary';
  if (counts.total === 0) {
    await orca.host.call('statusBar.update', {
      icon: 'agent',
      id,
      text: messages.statusBar.noAgents,
      tone: 'neutral',
      tooltip,
    });
  } else if (counts.attention > 0) {
    await orca.host.call('statusBar.update', {
      icon: 'warning',
      id,
      text: messages.statusBar.needYou(counts.attention),
      tone: 'warning',
      tooltip,
    });
  } else if (counts.running > 0) {
    await orca.host.call('statusBar.update', {
      icon: 'activity',
      id,
      text: messages.statusBar.running(counts.running),
      tone: 'accent',
      tooltip,
    });
  } else {
    await orca.host.call('statusBar.update', {
      icon: 'check',
      id,
      text: messages.statusBar.done(counts.done),
      tone: 'success',
      tooltip,
    });
  }
}
