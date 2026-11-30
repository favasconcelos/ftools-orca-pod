import type { OrcaWorkerApi } from 'orca/worker';

import type { AgentRow } from '@/shared/protocol';

import { toRows } from './agent-rows';
import { mapPool } from './map-pool';
import type { WorkspaceMeta } from './types';

const CONCURRENCY = 4;

export type AgentCollector = {
  refreshAll(): Promise<void>;
  /** Re-reads the named workspaces; a workspace it does not know triggers a full read. */
  refreshWorkspaces(ids: readonly string[]): Promise<void>;
  rows(): AgentRow[];
  truncated(): boolean;
};

/**
 * Reads agents from the host and keeps the latest rows per workspace.
 * @param orca The worker API.
 * @returns The collector handle.
 */
export function createAgentCollector(orca: OrcaWorkerApi): AgentCollector {
  const workspaces = new Map<string, WorkspaceMeta>();
  const rowsByWorkspace = new Map<string, AgentRow[]>();
  let truncated = false;

  async function fetchWorkspace(workspace: WorkspaceMeta): Promise<void> {
    try {
      const { agents } = await orca.host.call('agents.list', { workspaceId: workspace.id });
      rowsByWorkspace.set(workspace.id, toRows(workspace, agents));
    } catch (error) {
      // Keep the rows we had: one failing workspace must not blank the dashboard.
      orca.log(`agents.list failed for ${workspace.id}: ${(error as Error).message}`);
    }
  }

  async function refreshAll(): Promise<void> {
    const list = await orca.host.call('workspace.list', { includeStatus: true });
    truncated = list.truncated || list.statusTruncated === true;
    workspaces.clear();
    const active: WorkspaceMeta[] = [];
    for (const workspace of list.workspaces) {
      const meta: WorkspaceMeta = {
        branch: workspace.branch,
        id: workspace.id,
        name: workspace.name,
        project: workspace.project ?? null,
      };
      workspaces.set(workspace.id, meta);
      if (workspace.status?.state === 'inactive') {
        rowsByWorkspace.delete(workspace.id);
      } else {
        active.push(meta);
      }
    }
    for (const id of [...rowsByWorkspace.keys()]) {
      if (!workspaces.has(id)) {
        rowsByWorkspace.delete(id);
      }
    }
    await mapPool(active, CONCURRENCY, fetchWorkspace);
  }

  async function refreshWorkspaces(ids: readonly string[]): Promise<void> {
    const known: WorkspaceMeta[] = [];
    for (const id of ids) {
      const workspace = workspaces.get(id);
      if (!workspace) {
        return refreshAll();
      }
      known.push(workspace);
    }
    await mapPool(known, CONCURRENCY, fetchWorkspace);
  }

  return {
    refreshAll,
    refreshWorkspaces,
    rows: () => [...rowsByWorkspace.values()].flat(),
    truncated: () => truncated,
  };
}
