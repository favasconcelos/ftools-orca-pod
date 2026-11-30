import { assert, test } from 'orca/testing';

import type { AgentRow } from '@/shared/protocol';
import type { OpenCodeSource } from '@/worker/opencode-source-service';
import { createOpenCodeTabs } from '@/worker/opencode-tabs-service';
import { activeData, type TabSpec, tabsFile } from '~/fixtures/opencode';
import { makeRow, WORKSPACE } from '~/fixtures/rows';

type FakeServer = {
  active?: string[];
  forms?: string[];
  permissions?: string[];
  tabs?: TabSpec[];
  fail?: boolean;
};

function source(server: FakeServer): OpenCodeSource & { paths: string[] } {
  const paths: string[] = [];
  const times = { busy: 50, idle: 40, updated: 60 };
  return {
    async get(path) {
      paths.push(path);
      if (server.fail) {
        throw new Error('server down');
      }
      if (path === '/api/session/active') {
        return activeData(server.active ?? []);
      }
      const [, , , id, kind] = path.split('/');
      if (kind === 'permission') {
        return server.permissions?.includes(id ?? '') ? [{ id: 'perm' }] : [];
      }
      if (kind === 'form') {
        return server.forms?.includes(id ?? '') ? [{ id: 'frm' }] : [];
      }
      return { time: times };
    },
    paths,
    async readConfig() {
      return null;
    },
    async readTabs() {
      return tabsFile(WORKSPACE.path, server.tabs ?? []);
    },
  };
}

const TABS = [
  { id: 'ses_a', title: 'Fix login' },
  { id: 'ses_b', title: 'Write docs' },
  { id: 'ses_c', title: 'Add tests' },
];

function opencodeRow(): AgentRow {
  return { ...makeRow('t1', 'working', 1), agent: 'opencode', title: 'OC | Fix login' };
}

test('splits the OpenCode row into one row per tab with its own state', async () => {
  const fake = source({ active: ['ses_a', 'ses_b'], forms: ['ses_b'], tabs: TABS });
  const rows = await createOpenCodeTabs(fake).expand(WORKSPACE, [opencodeRow()]);
  assert.deepEqual(
    rows.map((row) => [row.title, row.state]),
    [
      ['Fix login', 'working'],
      ['Write docs', 'waiting'],
      ['Add tests', 'done'],
    ],
  );
  assert.equal(new Set(rows.map((row) => row.key)).size, 3);
  assert.equal(
    rows.every((row) => row.terminalId === 't1'),
    true,
  );
});

test('dates working and done tabs from OpenCode', async () => {
  const rows = await createOpenCodeTabs(source({ active: ['ses_a'], tabs: TABS })).expand(WORKSPACE, [opencodeRow()]);
  assert.equal(rows[0]?.stateStartedAt, 50);
  assert.equal(rows[1]?.stateStartedAt, 40);
});

test('a pending permission makes the tab blocked', async () => {
  const fake = source({ active: ['ses_c'], permissions: ['ses_c'], tabs: TABS });
  const rows = await createOpenCodeTabs(fake).expand(WORKSPACE, [opencodeRow()]);
  assert.equal(rows[2]?.state, 'blocked');
});

test('only asks about pending items for running tabs', async () => {
  const fake = source({ active: ['ses_a'], tabs: TABS });
  await createOpenCodeTabs(fake).expand(WORKSPACE, [opencodeRow()]);
  const asked = fake.paths.filter((path) => path.endsWith('/form') || path.endsWith('/permission'));
  assert.deepEqual(asked.sort(), ['/api/session/ses_a/form', '/api/session/ses_a/permission']);
});

test('keeps when a tab entered its state while nothing changes', async () => {
  const fake = source({ active: ['ses_a'], forms: ['ses_a'], tabs: TABS });
  const tabs = createOpenCodeTabs(fake);
  const first = await tabs.expand(WORKSPACE, [opencodeRow()]);
  const second = await tabs.expand(WORKSPACE, [opencodeRow()]);
  assert.equal(second[0]?.stateStartedAt, first[0]?.stateStartedAt);
});

test('keeps other agents in place', async () => {
  const other = makeRow('t2', 'working', 2);
  const rows = await createOpenCodeTabs(source({ tabs: TABS })).expand(WORKSPACE, [other, opencodeRow()]);
  assert.equal(rows[0], other);
  assert.equal(rows.length, 4);
});

test('leaves a single tab, a missing terminal and several terminals as Orca reported them', async () => {
  const one = [opencodeRow()];
  assert.deepEqual(await createOpenCodeTabs(source({ tabs: TABS.slice(0, 1) })).expand(WORKSPACE, one), one);
  const none = [makeRow('t2', 'working', 2)];
  assert.deepEqual(await createOpenCodeTabs(source({ tabs: TABS })).expand(WORKSPACE, none), none);
  const two = [opencodeRow(), { ...opencodeRow(), key: 'w1:t3', terminalId: 't3' }];
  assert.deepEqual(await createOpenCodeTabs(source({ tabs: TABS })).expand(WORKSPACE, two), two);
});

test('rejects when OpenCode cannot be read, so the caller keeps its rows', async () => {
  const tabs = createOpenCodeTabs(source({ fail: true, tabs: TABS }));
  await assert.rejects(tabs.expand(WORKSPACE, [opencodeRow()]), /server down/);
});
