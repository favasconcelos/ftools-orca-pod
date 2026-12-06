import { assert, mockHost, mountWorker, test } from 'orca/testing';

import * as main from '@/worker/worker-main';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

type FakeAgents = Record<string, { terminalId: string; state: string; title: string }[]>;

function setup(agents: FakeAgents) {
  return mockHost({
    results: {
      'agents.list': ({ workspaceId }: { workspaceId: string }) => ({
        agents: (agents[workspaceId] ?? []).map((agent) => ({
          ...agent,
          agent: 'claude',
          stateStartedAt: 100,
        })),
      }),
      'notifications.show': () => ({ delivered: true }),
      'statusBar.update': () => ({ ok: true }),
      'terminal.focus': () => ({ focused: true }),
      'workspace.list': () => ({
        truncated: false,
        workspaces: [
          {
            branch: 'main',
            hostId: 'local',
            id: 'w1',
            kind: 'worktree',
            name: 'api',
            path: '/a',
            project: 'shop',
            status: { lastActivityAt: 1, state: 'working', terminalCount: 2, unread: false },
          },
          {
            branch: 'ui',
            hostId: 'local',
            id: 'w2',
            kind: 'worktree',
            name: 'web',
            path: '/b',
            project: 'shop',
            status: { lastActivityAt: null, state: 'inactive', terminalCount: 0, unread: false },
          },
        ],
      }),
      'workspace.open': () => ({ opened: true }),
    },
  });
}

test('snapshots agents of active workspaces and updates the status bar', async () => {
  const host = setup({
    w1: [
      { state: 'blocked', terminalId: 't1', title: 'Fix login' },
      { state: 'working', terminalId: 't2', title: 'Docs' },
    ],
    w2: [{ state: 'working', terminalId: 't9', title: 'skipped' }],
  });
  const worker = await mountWorker(main, { host });
  const snapshot = await worker.request('agents.snapshot');
  assert.deepEqual(
    snapshot.rows.map((row) => row.title),
    ['Fix login', 'Docs'],
  );
  assert.equal(snapshot.rows[0]?.workspaceName, 'api');
  assert.deepEqual(host.callsOf('agents.list'), [{ workspaceId: 'w1' }]);
  const last = host.callsOf('statusBar.update').at(-1) as { text: string; tone: string };
  assert.equal(last.text, '1 need you');
  assert.equal(last.tone, 'warning');
  assert.deepEqual(worker.refusals, []);
  await worker.deactivate();
});

test('patches one workspace on a status event, posts it and notifies', async () => {
  const agents: FakeAgents = { w1: [{ state: 'working', terminalId: 't1', title: 'Fix login' }] };
  const host = setup(agents);
  const worker = await mountWorker(main, { host });
  await worker.request('agents.snapshot');

  agents.w1 = [{ state: 'blocked', terminalId: 't1', title: 'Fix login' }];
  await worker.emit('agent.status.changed', {
    paneKey: 'p',
    receivedAt: 1,
    state: 'blocked',
    terminalId: 't1',
    workspaceId: 'w1',
    workspaceListId: 'w1',
  });
  await wait(700);

  const post = worker.posts.filter((entry) => entry.event === 'agents.changed').at(-1);
  const posted = post?.payload as { rows: { state: string }[] } | undefined;
  assert.equal(posted?.rows[0]?.state, 'blocked');
  assert.equal(host.callsOf('workspace.list').length, 1);
  const titles = (host.callsOf('notifications.show') as { title: string }[]).map((n) => n.title);
  assert.deepEqual(titles, ['An agent needs you']);
  await worker.deactivate();
});

test('drops the row of a closed terminal on a workspace change without waiting for the poll', async () => {
  const agents: FakeAgents = { w1: [{ state: 'done', terminalId: 't1', title: 'Fix login' }] };
  const host = setup(agents);
  const worker = await mountWorker(main, { host });
  await worker.request('agents.snapshot');

  agents.w1 = [];
  await worker.emit('workspace.changed', { context: { branch: 'main', displayName: 'api', terminals: [], workspaceId: 'w1' } });
  await wait(700);

  const post = worker.posts.filter((entry) => entry.event === 'agents.changed').at(-1);
  const posted = post?.payload as { rows: unknown[] } | undefined;
  assert.deepEqual(posted?.rows, []);
  assert.equal(host.callsOf('workspace.list').length, 1);
  await worker.deactivate();
});

test('refreshes everything when the workspace change names no workspace', async () => {
  const host = setup({});
  const worker = await mountWorker(main, { host });
  await worker.request('agents.snapshot');

  await worker.emit('workspace.changed', { context: null });
  await wait(700);

  assert.equal(host.callsOf('workspace.list').length, 2);
  await worker.deactivate();
});

test('focuses the terminal, or the workspace when there is none', async () => {
  const host = setup({});
  const worker = await mountWorker(main, { host });
  await worker.request('agents.focus', { tabSessionId: null, terminalId: 't1', workspaceId: 'w1' });
  await worker.request('agents.focus', { tabSessionId: null, terminalId: null, workspaceId: 'w1' });
  assert.deepEqual(host.callsOf('terminal.focus'), [{ terminalId: 't1' }]);
  assert.deepEqual(host.callsOf('workspace.open'), [{ workspaceId: 'w1' }]);
  await worker.deactivate();
});

test("localizes the status bar and notifications after the panel reports Orca's locale", async () => {
  const agents: FakeAgents = { w1: [{ state: 'working', terminalId: 't1', title: 'Fix login' }] };
  const host = setup(agents);
  const worker = await mountWorker(main, { host });
  await worker.request('agents.snapshot');

  await worker.request('ui.locale', { locale: 'pt-BR' });
  const status = host.callsOf('statusBar.update').at(-1) as { text: string; tooltip: string };
  assert.equal(status.text, '1 em execução');
  assert.equal(status.tooltip, '0 precisam de você · 1 em execução · 0 concluídos');

  agents.w1 = [{ state: 'blocked', terminalId: 't1', title: 'Fix login' }];
  await worker.emit('agent.status.changed', {
    paneKey: 'p',
    receivedAt: 1,
    state: 'blocked',
    terminalId: 't1',
    workspaceId: 'w1',
    workspaceListId: 'w1',
  });
  await wait(700);

  const notification = host.callsOf('notifications.show').at(-1) as { body: string; title: string };
  assert.equal(notification.title, 'Um agente precisa de você');
  assert.equal(notification.body, 'api: Fix login');
  assert.deepEqual(worker.refusals, []);
  await worker.deactivate();
});
