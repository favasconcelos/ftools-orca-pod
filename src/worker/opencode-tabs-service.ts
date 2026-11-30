import type { AgentRow, AgentState } from '@/shared/protocol';

import { type TabStatus, toTabRows } from './agent-rows';
import { mapPool } from './map-pool';
import { hasPending, type OpenCodeTab, parseActiveIds, parseSessionTimes, parseTabs, stateStartOf, tabState } from './opencode-data';
import { createOpenCodeSource, type OpenCodeSource } from './opencode-source-service';
import type { WorkspaceMeta } from './types';

const CONCURRENCY = 4;

export type OpenCodeTabs = {
  /**
   * Replaces the workspace's OpenCode row with one row per open tab when it has several.
   * Every other row comes back unchanged. Rejects when OpenCode cannot be read, so the
   * caller can keep the rows it had.
   */
  expand(workspace: WorkspaceMeta, rows: readonly AgentRow[]): Promise<AgentRow[]>;
};

/**
 * Orca reports one agent per terminal, so the tabs of OpenCode's TUI collapse into one row
 * that follows the focused tab. This asks OpenCode itself for each tab.
 * @param source Where OpenCode's tabs and server are read from.
 * @returns The tab expander.
 */
export function createOpenCodeTabs(source: OpenCodeSource = createOpenCodeSource()): OpenCodeTabs {
  const entered = new Map<string, { state: AgentState; at: number }>();

  async function statusOf(tab: OpenCodeTab, running: boolean): Promise<TabStatus> {
    const [times, hasPermission, hasForm] = await Promise.all([
      source.get(`/api/session/${tab.sessionId}`).then(parseSessionTimes),
      running ? source.get(`/api/session/${tab.sessionId}/permission`).then(hasPending) : false,
      running ? source.get(`/api/session/${tab.sessionId}/form`).then(hasPending) : false,
    ]);
    const state = tabState({ hasForm, hasPermission, running });
    const previous = entered.get(tab.sessionId);
    const at = previous?.state === state ? previous.at : stateStartOf(state, times, Date.now());
    entered.set(tab.sessionId, { at, state });
    return { sessionId: tab.sessionId, state, stateStartedAt: at, title: tab.title };
  }

  return {
    async expand(workspace, rows) {
      const terminals = rows.filter((row) => row.agent === 'opencode');
      const [terminal] = terminals;
      // Tabs are stored per directory, so two OpenCode terminals in one workspace cannot be told apart.
      if (!terminal || terminals.length > 1) {
        return [...rows];
      }
      const tabs = parseTabs(await source.readTabs(), workspace.path);
      if (tabs.length < 2) {
        return [...rows];
      }
      const active = parseActiveIds(await source.get('/api/session/active'));
      const statuses = new Map<string, TabStatus>();
      await mapPool(tabs, CONCURRENCY, async (tab) => {
        statuses.set(tab.sessionId, await statusOf(tab, active.has(tab.sessionId)));
      });
      const ordered = tabs.flatMap((tab) => statuses.get(tab.sessionId) ?? []);
      return rows.flatMap((row) => (row === terminal ? toTabRows(row, ordered) : [row]));
    },
  };
}
