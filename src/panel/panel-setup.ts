import { env, type PanelContext, plugin, set } from 'orca';

import { messagesFor } from '@/shared/messages';

import { failureAtom, snapshotAtom } from './panel-atoms';

/**
 * Runs once before the first render: loads the snapshot and follows the worker's pushes.
 * What it pushes to `subscriptions` ends with the panel.
 * @param ctx The panel context Orca passes in.
 */
export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(plugin.on('agents.changed', (next) => set(snapshotAtom, next)));
  const loadSnapshot = () =>
    plugin.request('agents.snapshot').then(
      (next) => set(snapshotAtom, next),
      (error) => {
        const reason = error instanceof Error ? error.message : String(error);
        set(failureAtom, messagesFor(env.locale).couldNotLoadAgents(reason));
      },
    );
  // Tell the worker which language to use before its first snapshot can update the status bar.
  plugin
    .request('ui.locale', { locale: env.locale })
    .catch(() => undefined)
    .then(loadSnapshot);
}
