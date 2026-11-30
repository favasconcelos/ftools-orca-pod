import { assert, test } from 'orca/testing';

import { hasPending, parseActiveIds, parseSessionTimes, parseTabs, stateStartOf, tabPosition, tabState } from '@/worker/opencode-data';
import { activeData, tabsFile } from '~/fixtures/opencode';

const FILE = tabsFile('/work/api', [
  { id: 'ses_a', title: 'First' },
  { id: 'ses_b', title: 'Second' },
]);

test('reads the tabs of a directory in order, ignoring a trailing slash', () => {
  assert.deepEqual(parseTabs(FILE, '/work/api'), [
    { sessionId: 'ses_a', title: 'First' },
    { sessionId: 'ses_b', title: 'Second' },
  ]);
  assert.equal(parseTabs(FILE, '/work/api/').length, 2);
});

test('has no tabs for an unknown or empty directory, or a file it cannot read', () => {
  assert.deepEqual(parseTabs(FILE, '/work/none'), []);
  assert.deepEqual(parseTabs(tabsFile('/work/empty', []), '/work/empty'), []);
  assert.deepEqual(parseTabs('not json', '/work/api'), []);
  assert.deepEqual(parseTabs('{"cwd":{"/work/api":{"tabs":[{"title":"no id"},7]}}}', '/work/api'), []);
});

test('keeps a tab whose title is missing', () => {
  assert.deepEqual(parseTabs('{"cwd":{"/w":{"tabs":[{"sessionID":"ses_x"}]}}}', '/w'), [{ sessionId: 'ses_x', title: '' }]);
});

test('lists the running sessions', () => {
  assert.deepEqual([...parseActiveIds(activeData(['ses_a']))], ['ses_a']);
  assert.equal(parseActiveIds(undefined).size, 0);
});

test('tells pending items from an empty list', () => {
  assert.equal(hasPending([{ id: 'frm_1' }]), true);
  assert.equal(hasPending([]), false);
  assert.equal(hasPending(undefined), false);
});

test('reads session times and leaves out what is missing', () => {
  assert.deepEqual(parseSessionTimes({ time: { busy: 5, idle: 3, updated: 9, viewed: 1 } }), { busy: 5, idle: 3, updated: 9 });
  assert.deepEqual(parseSessionTimes({}), { busy: null, idle: null, updated: null });
});

test('a pending permission or question wins over running', () => {
  assert.equal(tabState({ hasForm: true, hasPermission: true, running: true }), 'blocked');
  assert.equal(tabState({ hasForm: true, hasPermission: false, running: true }), 'waiting');
  assert.equal(tabState({ hasForm: false, hasPermission: false, running: true }), 'working');
  assert.equal(tabState({ hasForm: false, hasPermission: false, running: false }), 'done');
});

test('dates a state from OpenCode, falling back to now', () => {
  const times = { busy: 5, idle: 3, updated: 9 };
  assert.equal(stateStartOf('working', times, 100), 5);
  assert.equal(stateStartOf('done', times, 100), 3);
  assert.equal(stateStartOf('done', { busy: null, idle: null, updated: 9 }, 100), 9);
  assert.equal(stateStartOf('working', { busy: null, idle: null, updated: null }, 100), 100);
  assert.equal(stateStartOf('waiting', times, 100), 100);
  assert.equal(stateStartOf('blocked', times, 100), 100);
});

test('finds the place of a session in its tab strip, whichever directory holds it', () => {
  assert.equal(tabPosition(FILE, 'ses_a'), 1);
  assert.equal(tabPosition(FILE, 'ses_b'), 2);
  assert.equal(tabPosition(FILE, 'ses_none'), null);
  assert.equal(tabPosition('not json', 'ses_a'), null);
});
