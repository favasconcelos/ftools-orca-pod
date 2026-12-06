import { assert, type MockRequests, mockHost, mount, test } from 'orca/testing';

import * as panel from '@/panel/panel-page';
import type { Snapshot } from '@/shared/protocol';
import { makeRow } from '~/fixtures/rows';

const NOW = Date.UTC(2026, 10, 30, 12);

const snapshot: Snapshot = {
  rows: [makeRow('Fix login', 'blocked', NOW - 60_000), makeRow('Docs', 'working', NOW - 5_000), makeRow('Release', 'done', NOW - 9_000)],
  truncated: false,
  updatedAt: NOW,
};

function panelHost(requests: MockRequests) {
  return mockHost({ requests: { 'ui.locale': () => ({ ok: true }), ...requests } });
}

test('lists agents by state and switches to the one pressed', async () => {
  const focused: unknown[] = [];
  const host = panelHost({
    'agents.focus': (input) => {
      focused.push(input);
      return { focused: true };
    },
    'agents.snapshot': () => snapshot,
  });
  const view = await mount(panel, { host });
  assert.ok(view.find({ label: 'Fix login' }));
  assert.ok(view.find({ label: 'Needs you · shop', type: 'List' }));
  assert.ok(view.find({ label: 'Running · shop', type: 'List' }));
  assert.deepEqual(
    view
      .findAll({ type: 'Box' })
      .map((box) => box.props.background)
      .filter(Boolean),
    ['warning', 'accent', 'success'],
  );

  assert.ok(view.find({ text: '1 need you' }));
  assert.ok(view.find({ text: /Blocked/ }));

  await view.press({ label: 'Fix login' });
  assert.deepEqual(focused, [{ tabSessionId: null, terminalId: 'Fix login', workspaceId: 'w1' }]);

  await view.select({ label: 'Filter agents' }, 'done');
  assert.ok(view.find({ label: 'Release' }));
  assert.equal(view.find({ label: 'Fix login' }), null);

  await view.post('agents.changed', { ...snapshot, rows: [] });
  assert.ok(view.find({ type: 'EmptyState' }));
  assert.deepEqual(view.errors, []);
  assert.deepEqual(view.refusals, []);
  await view.unmount();
});

test('groups the rows of a state by project and shows the agent as a logo', async () => {
  const other = { ...makeRow('Billing', 'working', NOW - 1_000), agent: 'pi', project: 'ledger' };
  const host = panelHost({
    'agents.snapshot': () => ({ ...snapshot, rows: [makeRow('Docs', 'working', NOW - 5_000), other, makeRow('Lint', 'working', NOW - 4_000)] }),
  });
  const view = await mount(panel, { host });
  assert.deepEqual(
    view.findAll({ type: 'List' }).map((list) => list.props.label),
    ['Running · shop', 'Running · ledger'],
  );
  assert.equal(view.findAll({ type: 'Image' })[0]?.props.alt, 'claude');
  assert.ok(view.find({ text: 'pi' }));
  await view.unmount();
});

test('says all clear when no agent needs the person', async () => {
  const host = panelHost({
    'agents.snapshot': () => ({ ...snapshot, rows: [makeRow('Docs', 'working', NOW)] }),
  });
  const view = await mount(panel, { host });
  assert.ok(view.find({ text: 'All clear' }));
  assert.equal(view.find({ text: /need you/ }), null);
  assert.ok(view.find({ text: '· 1 running' }));
  assert.equal(view.find({ text: /done/ }), null);
  await view.unmount();
});

test('shows a notice when Orca cut the workspace list short', async () => {
  const host = panelHost({
    'agents.snapshot': () => ({ ...snapshot, truncated: true }),
  });
  const view = await mount(panel, { host });
  assert.ok(view.find({ text: /some agents may be missing/, type: 'Callout' }));
  await view.unmount();
});

test('shows an error when switching fails', async () => {
  const host = panelHost({
    'agents.focus': () => {
      throw new Error('gone');
    },
    'agents.snapshot': () => snapshot,
  });
  const view = await mount(panel, { host });
  await view.press({ label: 'Fix login' });
  assert.ok(view.find({ text: /Could not open Fix login/ }));
  await view.unmount();
});

test('shows an error when the worker cannot be reached', async () => {
  const host = panelHost({
    'agents.snapshot': () => {
      throw new Error('down');
    },
  });
  const view = await mount(panel, { host });
  assert.ok(view.find({ text: /Could not load agents/ }));
  await view.unmount();
});

test("renders in Portuguese and tells the worker Orca's locale", async () => {
  const locales: unknown[] = [];
  const host = mockHost({
    requests: {
      'agents.snapshot': () => snapshot,
      'ui.locale': (input) => {
        locales.push(input);
        return { ok: true };
      },
    },
  });
  const view = await mount(panel, { host, locale: 'pt-BR' });
  assert.deepEqual(locales, [{ locale: 'pt-BR' }]);
  assert.ok(view.find({ text: 'Precisa de você' }));
  assert.ok(view.find({ text: '1 precisa de você' }));
  assert.ok(view.find({ label: 'Precisa de você · shop', type: 'List' }));
  await view.select({ label: 'Filtrar agentes' }, 'done');
  assert.ok(view.find({ text: 'Concluídos' }));
  await view.unmount();
});
