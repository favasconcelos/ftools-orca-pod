/// <reference types="node" />

import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const API_TIMEOUT_MS = 8000;
const API_MAX_BUFFER = 16 * 1024 * 1024;

export type OpenCodeSource = {
  /** The text of OpenCode's `tabs.json`. */
  readTabs(): Promise<string>;
  /** The text of the user's `cli.json`, or null when there is none. */
  readConfig(): Promise<string | null>;
  /** `data` of a GET to OpenCode's local server; rejects when the request fails. */
  get(path: string): Promise<unknown>;
};

/**
 * Reads OpenCode's own state: the TUI's tab file, and its server through the `opencode` CLI,
 * which knows where the server runs and how to authenticate.
 * @returns The source over this machine's OpenCode.
 */
export function createOpenCodeSource(): OpenCodeSource {
  const stateHome = process.env.XDG_STATE_HOME || join(homedir(), '.local', 'state');
  const configHome = process.env.XDG_CONFIG_HOME || join(homedir(), '.config');
  return {
    async get(path) {
      const { stdout } = await run('opencode', ['api', 'GET', path], { maxBuffer: API_MAX_BUFFER, timeout: API_TIMEOUT_MS });
      const body: unknown = JSON.parse(stdout);
      return typeof body === 'object' && body !== null && 'data' in body ? body.data : undefined;
    },
    async readConfig() {
      try {
        return await readFile(join(configHome, 'opencode', 'cli.json'), 'utf8');
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
          return null;
        }
        throw error;
      }
    },
    readTabs: () => readFile(join(stateHome, 'opencode', 'latest', 'tui', 'tabs.json'), 'utf8'),
  };
}
