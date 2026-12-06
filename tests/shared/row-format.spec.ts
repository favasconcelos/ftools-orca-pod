import { assert, test } from 'orca/testing';

import { rowLocation, rowTitle } from '@/shared/row-format';
import { makeRow } from '~/fixtures/rows';

test('names a row by title, then task, then agent kind', () => {
  const row = makeRow('a', 'done', 1);
  assert.equal(rowTitle(row), 'a');
  assert.equal(rowTitle({ ...row, task: 'Fix it', title: ' ' }), 'Fix it');
  assert.equal(rowTitle({ ...row, task: null, title: null }), 'claude');
  assert.equal(rowTitle({ ...row, agent: null, task: null, title: null }), 'Agent');
  assert.equal(rowTitle({ ...row, agent: null, task: null, title: null }, 'Agente'), 'Agente');
});

test('shows the branch only when it differs from the workspace name', () => {
  const row = makeRow('a', 'done', 1);
  assert.equal(rowLocation(row), 'api · feat/x');
  assert.equal(rowLocation({ ...row, branch: 'api' }), 'api');
  assert.equal(rowLocation({ ...row, branch: null }), 'api');
});
