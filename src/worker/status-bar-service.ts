import type { OrcaWorkerApi } from 'orca/worker';

import type { AgentRow } from '@/shared/protocol';
import { countRows } from '@/shared/row-counts';

/**
 * Writes the dashboard counts to the plugin's `summary` status bar item.
 * @param orca The worker API.
 * @param rows Every agent row.
 * @returns Resolves once the host has applied the update.
 */
export async function updateStatusBar(orca: OrcaWorkerApi, rows: readonly AgentRow[]): Promise<void> {
  const counts = countRows(rows);
  const tooltip = `${counts.attention} need you · ${counts.running} running · ${counts.done} done`;
  const id = 'summary';
  if (counts.total === 0) {
    await orca.host.call('statusBar.update', {
      icon: 'agent',
      id,
      text: 'No agents',
      tone: 'neutral',
      tooltip,
    });
  } else if (counts.attention > 0) {
    await orca.host.call('statusBar.update', {
      icon: 'warning',
      id,
      text: `${counts.attention} need you`,
      tone: 'warning',
      tooltip,
    });
  } else if (counts.running > 0) {
    await orca.host.call('statusBar.update', {
      icon: 'activity',
      id,
      text: `${counts.running} running`,
      tone: 'accent',
      tooltip,
    });
  } else {
    await orca.host.call('statusBar.update', {
      icon: 'check',
      id,
      text: `${counts.done} done`,
      tone: 'success',
      tooltip,
    });
  }
}
