import { assert, test } from 'orca/testing';

import { countRows } from '@/shared/row-counts';
import { makeRow } from '~/fixtures/rows';

test('counts rows per group', () => {
  const rows = [makeRow('a', 'blocked', 1), makeRow('b', 'waiting', 1), makeRow('c', 'working', 1), makeRow('d', 'done', 1)];
  assert.deepEqual(countRows(rows), { attention: 2, done: 1, running: 1, total: 4 });
  assert.deepEqual(countRows([]), { attention: 0, done: 0, running: 0, total: 0 });
});
