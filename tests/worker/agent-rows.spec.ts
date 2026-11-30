import { assert, test } from 'orca/testing';

import { sortRows, toRows } from '@/worker/agent-rows';
import { makeRow, WORKSPACE } from '~/fixtures/rows';

test('sorts needs-you first, oldest first, done newest first', () => {
  const rows = [
    makeRow('d-old', 'done', 1),
    makeRow('r-new', 'working', 9),
    makeRow('d-new', 'done', 5),
    makeRow('a', 'blocked', 7),
    makeRow('r-old', 'working', 2),
    makeRow('a-old', 'waiting', 3),
  ];
  assert.deepEqual(
    sortRows(rows).map((row) => row.title),
    ['a-old', 'a', 'r-old', 'r-new', 'd-new', 'd-old'],
  );
});

test('joins agents with their workspace and keeps keys unique', () => {
  const rows = toRows(WORKSPACE, [
    {
      agent: null,
      sessionId: 's',
      state: 'done',
      stateStartedAt: 0,
      terminalId: null,
      title: null,
    },
    {
      agent: 'codex',
      sessionId: 's',
      state: 'done',
      stateStartedAt: 0,
      task: { title: 'Fix it' },
      terminalId: null,
      title: null,
    },
  ]);
  assert.equal(new Set(rows.map((row) => row.key)).size, 2);
  assert.equal(rows[0]?.workspaceName, 'api');
  assert.equal(rows[1]?.task, 'Fix it');
});
