import { plugin, set } from 'orca';

import type { Messages } from '@/shared/messages';
import type { AgentRow } from '@/shared/protocol';
import { rowTitle } from '@/shared/row-format';

import { failureAtom } from './panel-atoms';

/**
 * Asks the worker to show an agent's terminal; reports a failure in the panel.
 * @param row The agent the person pressed.
 * @param messages The panel's texts.
 * @returns Resolves once the worker has answered.
 */
export async function focusAgent(row: AgentRow, messages: Messages): Promise<void> {
  try {
    await plugin.request('agents.focus', {
      tabSessionId: row.tabSessionId,
      terminalId: row.terminalId,
      workspaceId: row.workspaceId,
    });
    set(failureAtom, null);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    set(failureAtom, messages.couldNotOpen(rowTitle(row, messages.agentFallback), reason));
  }
}
