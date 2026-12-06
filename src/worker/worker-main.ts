import type { OrcaWorkerApi } from 'orca/worker';

import { type AgentSync, createAgentSync } from './agent-sync-service';
import { focusAgent } from './focus-agent-service';
import { createOpenCodeSource } from './opencode-source-service';

let sync: AgentSync | null = null;

/**
 * Starts the agent sync and answers the panel's requests.
 * @param orca The worker API Orca passes in.
 */
// biome-ignore lint/style/noDefaultExport: Orca loads the worker through its default export.
export default function activate(orca: OrcaWorkerApi): void {
  const current = createAgentSync(orca);
  sync = current;
  orca.panels.handle('agents.snapshot', () => current.snapshot());
  orca.panels.handle('ui.locale', ({ locale }) => {
    current.setLocale(locale);
    return { ok: true } as const;
  });
  const source = createOpenCodeSource();
  orca.panels.handle('agents.focus', (target) => focusAgent(orca, target, source));
}

/** Stops the sync timers before Orca stops the worker. */
export function deactivate(): void {
  sync?.dispose();
  sync = null;
}
