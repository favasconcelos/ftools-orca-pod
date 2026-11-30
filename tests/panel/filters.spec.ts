import { assert, test } from 'orca/testing';

import { asFilter, filterRows } from '@/panel/filters';
import { makeRow } from '~/fixtures/rows';

test('narrows unknown values to a filter', () => {
  assert.equal(asFilter('done'), 'done');
  assert.equal(asFilter('nope'), 'all');
  assert.equal(asFilter(undefined), 'all');
});

test('filters rows by group', () => {
  const rows = [makeRow('a', 'blocked', 1), makeRow('b', 'working', 1), makeRow('c', 'done', 1)];
  assert.equal(filterRows(rows, 'all').length, 3);
  assert.deepEqual(
    filterRows(rows, 'attention').map((row) => row.title),
    ['a'],
  );
  assert.deepEqual(filterRows(rows, 'done').length, 1);
});
