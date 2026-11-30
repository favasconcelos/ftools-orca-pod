import { assert, test } from 'orca/testing';

import { mapPool } from '@/worker/map-pool';

test('processes every item with a bounded number in flight', async () => {
  let active = 0;
  let peak = 0;
  const done: number[] = [];
  await mapPool([1, 2, 3, 4, 5, 6], 2, async (item) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, 1));
    active -= 1;
    done.push(item);
  });
  assert.equal(peak, 2);
  assert.deepEqual(done.sort(), [1, 2, 3, 4, 5, 6]);
});

test('resolves with no items', async () => {
  await mapPool([], 4, async () => {
    assert.fail('nothing to run');
  });
});
