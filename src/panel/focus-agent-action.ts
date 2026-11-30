import { plugin, set } from 'orca';

import type { AgentRow } from '@/shared/protocol';
import { rowTitle } from '@/shared/row-format';

import { failureAtom } from './panel-atoms';

/**
 * Asks the worker to show an agent's terminal; reports a failure in the panel.
 * @param row The agent the person pressed.
 * @returns Resolves once the worker has answered.
 */
export async function focusAgent(row: AgentRow): Promise<void> {
  try {
    await plugin.request('agents.focus', {
      tabSessionId: row.tabSessionId,
      terminalId: row.terminalId,
      workspaceId: row.workspaceId,
    });
    set(failureAtom, null);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    set(failureAtom, `Could not open ${rowTitle(row)}: ${reason}`);
  }
}
