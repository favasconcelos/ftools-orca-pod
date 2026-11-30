import type { OrcaWorkerApi } from 'orca/worker';

import type { OpenCodeSource } from './opencode-source-service';
import { selectOpenCodeTab } from './opencode-tab-focus-service';

type FocusTarget = { terminalId: string | null; workspaceId: string; tabSessionId: string | null };

async function showTab(orca: OrcaWorkerApi, source: OpenCodeSource, terminalId: string, sessionId: string): Promise<void> {
  try {
    const sent = await selectOpenCodeTab(source, async (id, text) => (await orca.host.call('terminal.sendText', { terminalId: id, text })).accepted, { sessionId, terminalId });
    if (!sent) {
      orca.log(`could not show OpenCode tab ${sessionId}: its place or shortcut is unknown`);
    }
  } catch (error) {
    // The terminal is already in front, so a failed tab switch is not worth failing the press.
    orca.log(`could not show OpenCode tab ${sessionId}: ${(error as Error).message}`);
  }
}

/**
 * Shows an agent's terminal, or its workspace when it has no terminal or focusing it fails.
 * For one tab of an OpenCode terminal it then switches the TUI to that tab.
 * @param orca The worker API.
 * @param target The terminal, workspace and, for an OpenCode tab, session of the agent.
 * @param target.terminalId The terminal to focus, or null.
 * @param target.workspaceId The workspace to open as a fallback.
 * @param target.tabSessionId The OpenCode session whose tab to show, or null.
 * @param source Where OpenCode's tab file and config are read from.
 * @returns Whether Orca moved to it.
 */
export async function focusAgent(orca: OrcaWorkerApi, target: FocusTarget, source: OpenCodeSource): Promise<{ focused: boolean }> {
  if (target.terminalId) {
    try {
      const result = await orca.host.call('terminal.focus', { terminalId: target.terminalId });
      if (result.focused && target.tabSessionId) {
        await showTab(orca, source, target.terminalId, target.tabSessionId);
      }
      return result;
    } catch (error) {
      orca.log(`terminal.focus failed, opening the workspace instead: ${(error as Error).message}`);
    }
  }
  await orca.host.call('workspace.open', { workspaceId: target.workspaceId });
  return { focused: true };
}
