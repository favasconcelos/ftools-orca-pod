import { Callout, type OrcaNode, read, Stack, set, Tab, Tabs } from 'orca';

import { AgentsContent } from '@/panel/components/agents-content-section';
import { PanelHeader } from '@/panel/components/panel-header-section';
import { countRows } from '@/shared/row-counts';

import { asFilter, type Filter } from './filters';
import { failureAtom, filterAtom, snapshotAtom } from './panel-atoms';

export { setup } from './panel-setup';

/**
 * The pod panel: title and summary, notices, filter tabs and the agent groups.
 * @returns The panel tree.
 */
// biome-ignore lint/style/noDefaultExport: Orca renders the panel from its default export.
export default function Panel(): OrcaNode {
  const data = read(snapshotAtom);
  const selected = read(filterAtom);
  const error = read(failureAtom);
  const tab = (value: Filter, label: string): OrcaNode => (
    <Tab key={value} label={label} value={value}>
      {selected === value ? <AgentsContent data={data} selected={selected} /> : null}
    </Tab>
  );
  return (
    <Stack gap="md">
      <PanelHeader counts={countRows(data?.rows ?? [])} />
      {error ? <Callout tone="danger">{error}</Callout> : null}
      {data?.truncated ? <Callout tone="warning">Orca cut its workspace list short, so some agents may be missing.</Callout> : null}
      <Tabs label="Filter agents" onChange={(value) => set(filterAtom, asFilter(value))} value={selected}>
        {tab('all', 'All')}
        {tab('attention', 'Needs you')}
        {tab('running', 'Running')}
        {tab('done', 'Done')}
      </Tabs>
    </Stack>
  );
}
