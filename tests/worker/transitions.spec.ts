import { assert, test } from 'orca/testing';

import type { AgentState } from '@/shared/protocol';
import { findTransitions } from '@/worker/transitions';
import { makeRow } from '~/fixtures/rows';

test('finds agents that newly need you or just finished', () => {
  const rows = [makeRow('a', 'blocked', 1), makeRow('b', 'done', 1), makeRow('c', 'done', 1), makeRow('d', 'working', 1), makeRow('e', 'waiting', 1)];
  const previous = new Map<string, AgentState>([
    ['w1:a', 'working'],
    ['w1:b', 'working'],
    ['w1:c', 'done'],
    ['w1:e', 'blocked'],
  ]);
  const { attention, finished } = findTransitions(previous, rows);
  assert.deepEqual(
    attention.map((row) => row.title),
    ['a'],
  );
  assert.deepEqual(
    finished.map((row) => row.title),
    ['b'],
  );
});
