import { assert, test } from 'orca/testing';

import type { OpenCodeSource } from '@/worker/opencode-source-service';
import { selectOpenCodeTab } from '@/worker/opencode-tab-focus-service';
import { tabsFile } from '~/fixtures/opencode';

const TABS = tabsFile('/work/api', [
  { id: 'ses_a', title: 'One' },
  { id: 'ses_b', title: 'Two' },
  { id: 'ses_c', title: 'Three' },
]);

function source(config: string | null): OpenCodeSource {
  return {
    async get() {
      return undefined;
    },
    async readConfig() {
      return config;
    },
    async readTabs() {
      return TABS;
    },
  };
}

function recorder(): { sent: [string, string][]; send: (terminalId: string, text: string) => Promise<boolean> } {
  const sent: [string, string][] = [];
  return {
    send: async (terminalId, text) => {
      sent.push([terminalId, text]);
      return true;
    },
    sent,
  };
}

test('types the shortcut of the tab into the terminal', async () => {
  const { send, sent } = recorder();
  const done = await selectOpenCodeTab(source('{"keybinds":{"leader":"ctrl+space"}}'), send, { sessionId: 'ses_c', terminalId: 't1' });
  assert.equal(done, true);
  assert.deepEqual(sent, [['t1', '\u00003']]);
});

test('sends nothing for a tab that is no longer open', async () => {
  const { send, sent } = recorder();
  assert.equal(await selectOpenCodeTab(source(null), send, { sessionId: 'ses_gone', terminalId: 't1' }), false);
  assert.deepEqual(sent, []);
});

test('sends nothing when the shortcut cannot be worked out', async () => {
  const { send, sent } = recorder();
  assert.equal(await selectOpenCodeTab(source('{"keybinds":{"leader":"alt+x"}}'), send, { sessionId: 'ses_a', terminalId: 't1' }), false);
  assert.deepEqual(sent, []);
});

test('reports a terminal that did not accept the keys', async () => {
  const done = await selectOpenCodeTab(source(null), async () => false, { sessionId: 'ses_a', terminalId: 't1' });
  assert.equal(done, false);
});
