import { assert, test } from 'orca/testing';

import { groupByProject, NO_PROJECT } from '@/shared/project-groups';
import { makeRow } from '~/fixtures/rows';

test('clusters rows by project in the order the projects first appear', () => {
  const a = makeRow('a', 'done', 3);
  const b = { ...makeRow('b', 'done', 2), project: 'ledger' };
  const c = makeRow('c', 'done', 1);
  const groups = groupByProject([a, b, c]);
  assert.deepEqual(
    groups.map((group) => [group.name, group.rows.map((row) => row.terminalId)]),
    [
      ['shop', ['a', 'c']],
      ['ledger', ['b']],
    ],
  );
});

test('puts rows without a project together', () => {
  const rows = [
    { ...makeRow('a', 'done', 1), project: null },
    { ...makeRow('b', 'done', 1), project: ' ' },
  ];
  assert.deepEqual(
    groupByProject(rows).map((group) => [group.name, group.rows.length]),
    [[NO_PROJECT, 2]],
  );
  assert.deepEqual(
    groupByProject(rows, 'Sem projeto').map((group) => [group.name, group.rows.length]),
    [['Sem projeto', 2]],
  );
});
