import { EmptyState, type OrcaNode, Skeleton, Stack } from 'orca';

import { GROUPS } from '@/panel/agent-presentation';
import { type Filter, filterRows } from '@/panel/filters';
import { groupOf } from '@/shared/agent-state';
import type { Messages } from '@/shared/messages';
import type { Snapshot } from '@/shared/protocol';

import { AgentGroup } from './agent-group-section';

/**
 * The body of the selected tab: a placeholder while loading, an empty state, or the groups.
 * @param props Component props.
 * @param props.data The latest snapshot, or null while loading.
 * @param props.messages The panel's texts.
 * @param props.selected The selected filter.
 * @returns The tab content.
 */
export function AgentsContent({ data, messages, selected }: { data: Snapshot | null; messages: Messages; selected: Filter }): OrcaNode {
  if (data === null) {
    return <Skeleton label={messages.loadingAgents} lines={3} shape="text" />;
  }
  const rows = filterRows(data.rows, selected);
  if (rows.length === 0) {
    const empty = data.rows.length === 0 ? messages.emptyNoAgents : messages.emptyNoMatch;
    return <EmptyState description={empty.description} icon={data.rows.length === 0 ? 'bot' : 'check'} title={empty.title} />;
  }
  return (
    <Stack gap="md">
      {GROUPS.map((group) => (
        <AgentGroup group={group} key={group} messages={messages} rows={rows.filter((row) => groupOf(row.state) === group)} />
      ))}
    </Stack>
  );
}
