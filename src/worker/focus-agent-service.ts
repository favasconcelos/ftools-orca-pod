import type { OrcaWorkerApi } from 'orca/worker';

/**
 * Shows an agent's terminal, or its workspace when it has no terminal or focusing it fails.
 * @param orca The worker API.
 * @param target The terminal and workspace of the agent.
 * @param target.terminalId The terminal to focus, or null.
 * @param target.workspaceId The workspace to open as a fallback.
 * @returns Whether Orca moved to it.
 */
export async function focusAgent(orca: OrcaWorkerApi, target: { terminalId: string | null; workspaceId: string }): Promise<{ focused: boolean }> {
  if (target.terminalId) {
    try {
      return await orca.host.call('terminal.focus', { terminalId: target.terminalId });
    } catch (error) {
      orca.log(`terminal.focus failed, opening the workspace instead: ${(error as Error).message}`);
    }
  }
  await orca.host.call('workspace.open', { workspaceId: target.workspaceId });
  return { focused: true };
}
