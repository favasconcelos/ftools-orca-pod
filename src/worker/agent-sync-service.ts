import type { OrcaWorkerApi } from 'orca/worker';

import { messagesFor } from '@/shared/messages';
import type { Snapshot } from '@/shared/protocol';

import { createAgentCollector } from './agent-collector-service';
import { sortRows } from './agent-rows';
import { createNotifier } from './notifier-service';
import { createRefreshScheduler } from './refresh-scheduler-service';
import { updateStatusBar } from './status-bar-service';

const EVENT_DEBOUNCE_MS = 400;
const FULL_REFRESH_MS = 60_000;

export type AgentSync = {
  /** The latest snapshot; loads it first when nothing has been read yet. */
  snapshot(): Promise<Snapshot>;
  /** Switches the status bar and notifications to Orca's current UI language. */
  setLocale(locale: string): void;
  dispose(): void;
};

/**
 * Keeps one snapshot of every agent: patches it on host events, rebuilds it on a timer, and
 * pushes each change to open panels, the status bar and notifications.
 * @param orca The worker API.
 * @returns The sync handle.
 */
export function createAgentSync(orca: OrcaWorkerApi): AgentSync {
  const collector = createAgentCollector(orca);
  const notify = createNotifier(orca);
  const dirty = new Set<string>();
  let needFull = true;
  let loaded = false;
  let messages = messagesFor(undefined);
  let snapshot: Snapshot = { rows: [], truncated: false, updatedAt: 0 };

  async function publish(): Promise<void> {
    const rows = sortRows(collector.rows());
    snapshot = { rows, truncated: collector.truncated(), updatedAt: Date.now() };
    loaded = true;
    orca.panels.post('agents.changed', snapshot);
    const results = await Promise.allSettled([notify(rows, messages), updateStatusBar(orca, rows, messages)]);
    for (const result of results) {
      if (result.status === 'rejected') {
        orca.log(`publish side effect failed: ${String(result.reason)}`);
      }
    }
  }

  async function refresh(): Promise<void> {
    const ids = [...dirty];
    dirty.clear();
    if (needFull) {
      needFull = false;
      await collector.refreshAll();
    } else if (ids.length > 0) {
      await collector.refreshWorkspaces(ids);
    }
    await publish();
  }

  const scheduler = createRefreshScheduler(
    refresh,
    (error) => {
      needFull = true;
      orca.log(`refresh failed: ${(error as Error).message}`);
    },
    EVENT_DEBOUNCE_MS,
  );

  const requestFull = (): void => {
    needFull = true;
    scheduler.schedule();
  };

  orca.events.on('agent.status.changed', (event) => {
    const id = event.workspaceListId ?? event.workspaceId;
    if (id) {
      dirty.add(id);
    } else {
      needFull = true;
    }
    scheduler.schedule();
  });
  // Orca sends nothing when a closed terminal's agent disappears, but it does announce the closed terminal.
  orca.events.on('workspace.changed', ({ context }) => {
    if (context?.workspaceId) {
      dirty.add(context.workspaceId);
    } else {
      needFull = true;
    }
    scheduler.schedule();
  });
  orca.events.on('workspace.created', requestFull);
  orca.events.on('workspace.removed', requestFull);

  const interval = setInterval(() => {
    needFull = true;
    scheduler.schedule(0);
  }, FULL_REFRESH_MS);
  scheduler.schedule(0);

  return {
    dispose() {
      clearInterval(interval);
      scheduler.dispose();
    },
    setLocale(locale) {
      messages = messagesFor(locale);
      if (loaded) {
        void updateStatusBar(orca, snapshot.rows, messages).catch((error) => {
          orca.log(`status bar update failed: ${String(error)}`);
        });
      }
    },
    async snapshot() {
      if (!loaded) {
        needFull = true;
        await scheduler.flush();
      }
      return snapshot;
    },
  };
}
