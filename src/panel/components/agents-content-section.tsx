import { EmptyState, type OrcaNode, Skeleton, Stack } from 'orca';

import { GROUPS } from '@/panel/agent-presentation';
import { type Filter, filterRows } from '@/panel/filters';
import { groupOf } from '@/shared/agent-state';
import type { Snapshot } from '@/shared/protocol';

import { AgentGroup } from './agent-group-section';

/**
 * The body of the selected tab: a placeholder while loading, an empty state, or the groups.
 * @param props Component props.
 * @param props.data The latest snapshot, or null while loading.
 * @param props.selected The selected filter.
 * @returns The tab content.
 */
export function AgentsContent({ data, selected }: { data: Snapshot | null; selected: Filter }): OrcaNode {
  if (data === null) {
    return <Skeleton label="Loading agents" lines={3} shape="text" />;
  }
  const rows = filterRows(data.rows, selected);
  if (rows.length === 0) {
    const none = data.rows.length === 0;
    return (
      <EmptyState
        description={none ? 'Start an agent in any workspace and it shows up here.' : 'No agent is in this state right now.'}
        icon={none ? 'bot' : 'check'}
        title={none ? 'No agents running' : 'Nothing here'}
      />
    );
  }
  return (
    <Stack gap="md">
      {GROUPS.map((group) => (
        <AgentGroup group={group} key={group} rows={rows.filter((row) => groupOf(row.state) === group)} />
      ))}
    </Stack>
  );
}
