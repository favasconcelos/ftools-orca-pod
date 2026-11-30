import { assert, test } from 'orca/testing';

import { createRefreshScheduler } from '@/worker/refresh-scheduler-service';

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

test('coalesces scheduled calls into one run', async () => {
  let runs = 0;
  const scheduler = createRefreshScheduler(
    async () => {
      runs += 1;
    },
    () => undefined,
    5,
  );
  scheduler.schedule();
  scheduler.schedule();
  scheduler.schedule();
  await wait(30);
  assert.equal(runs, 1);
  scheduler.dispose();
});

test('runs once more when asked during a run, never in parallel', async () => {
  let runs = 0;
  let active = 0;
  let overlapped = false;
  const scheduler = createRefreshScheduler(
    async () => {
      runs += 1;
      active += 1;
      overlapped ||= active > 1;
      await wait(5);
      active -= 1;
    },
    () => undefined,
    0,
  );
  const first = scheduler.flush();
  const second = scheduler.flush();
  await Promise.all([first, second]);
  assert.equal(runs, 2);
  assert.equal(overlapped, false);
});

test('reports a failure and keeps working', async () => {
  const errors: unknown[] = [];
  let fail = true;
  const scheduler = createRefreshScheduler(
    async () => {
      if (fail) {
        throw new Error('boom');
      }
    },
    (error) => errors.push(error),
    0,
  );
  await scheduler.flush();
  fail = false;
  await scheduler.flush();
  assert.equal(errors.length, 1);
});

test('dispose cancels a waiting run', async () => {
  let runs = 0;
  const scheduler = createRefreshScheduler(
    async () => {
      runs += 1;
    },
    () => undefined,
    5,
  );
  scheduler.schedule();
  scheduler.dispose();
  await wait(20);
  assert.equal(runs, 0);
});
