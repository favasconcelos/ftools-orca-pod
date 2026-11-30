import { assert, test } from 'orca/testing';

import { groupOf } from '@/shared/agent-state';

test('groups blocked and waiting as needing the person', () => {
  assert.equal(groupOf('blocked'), 'attention');
  assert.equal(groupOf('waiting'), 'attention');
  assert.equal(groupOf('working'), 'running');
  assert.equal(groupOf('done'), 'done');
});
