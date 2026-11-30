import { assert, test } from 'orca/testing';

import { tabSelectKeys } from '@/worker/opencode-keys';

const config = (keybinds: Record<string, unknown>): string => JSON.stringify({ keybinds });

test('uses the default leader, ctrl+x, when there is no config', () => {
  assert.equal(tabSelectKeys(null, 2), '\u00182');
  assert.equal(tabSelectKeys('{}', 3), '\u00183');
});

test('uses the leader from the config, including ctrl+space', () => {
  assert.equal(tabSelectKeys(config({ leader: 'ctrl+space' }), 2), '\u00002');
  assert.equal(tabSelectKeys(config({ leader: 'Ctrl+B' }), 1), '\u00021');
  assert.equal(tabSelectKeys(config({ leader: ['ctrl+space', 'ctrl+a'] }), 1), '\u00001');
});

test('the tenth tab is on 0', () => {
  assert.equal(tabSelectKeys(null, 10), '\u00180');
});

test('keeps the leader binding when the config only adds another key', () => {
  assert.equal(tabSelectKeys(config({ 'session.tab.select.2': '<leader>2,ctrl+2' }), 2), '\u00182');
});

test('gives up when the binding moved, is off, or the leader is not a control key', () => {
  assert.equal(tabSelectKeys(config({ 'session.tab.select.2': 'ctrl+2' }), 2), null);
  assert.equal(tabSelectKeys(config({ 'session.tab.select.2': false }), 2), null);
  assert.equal(tabSelectKeys(config({ 'session.tab.select.2': 'none' }), 2), null);
  assert.equal(tabSelectKeys(config({ leader: 'alt+x' }), 2), null);
  assert.equal(tabSelectKeys(config({ leader: 'ctrl+shift+x' }), 2), null);
});

test('gives up on a position outside the shortcuts or a config it cannot read', () => {
  assert.equal(tabSelectKeys(null, 0), null);
  assert.equal(tabSelectKeys(null, 11), null);
  assert.equal(tabSelectKeys(null, 1.5), null);
  assert.equal(tabSelectKeys('not json', 2), null);
});
