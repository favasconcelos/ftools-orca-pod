import type { AgentState } from '@/shared/protocol';

export type OpenCodeTab = { sessionId: string; title: string };
export type SessionTimes = { busy: number | null; idle: number | null; updated: number | null };
export type TabFacts = { running: boolean; hasPermission: boolean; hasForm: boolean };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' ? value : null;
}

function withoutTrailingSlash(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, '') : path;
}

function directoriesOf(raw: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  return isRecord(parsed) && isRecord(parsed.cwd) ? parsed.cwd : {};
}

function tabsOf(entry: unknown): OpenCodeTab[] {
  const tabs = isRecord(entry) && Array.isArray(entry.tabs) ? entry.tabs : [];
  return tabs.flatMap((tab): OpenCodeTab[] => {
    if (!isRecord(tab) || typeof tab.sessionID !== 'string') {
      return [];
    }
    return [{ sessionId: tab.sessionID, title: typeof tab.title === 'string' ? tab.title : '' }];
  });
}

/**
 * Reads the tabs OpenCode's TUI has open for a directory from its `tabs.json` state file.
 * @param raw The file's text.
 * @param directory The directory the TUI was started in.
 * @returns The open tabs in order; empty when the file is malformed or the directory has none.
 */
export function parseTabs(raw: string, directory: string): OpenCodeTab[] {
  const wanted = withoutTrailingSlash(directory);
  const entry = Object.entries(directoriesOf(raw)).find(([key]) => withoutTrailingSlash(key) === wanted)?.[1];
  return tabsOf(entry);
}

/**
 * Finds where a session sits in the tab strip of whichever directory holds it.
 * @param raw The text of `tabs.json`.
 * @param sessionId The session to find.
 * @returns Its place counting from 1, or null when no directory has it open.
 */
export function tabPosition(raw: string, sessionId: string): number | null {
  for (const entry of Object.values(directoriesOf(raw))) {
    const index = tabsOf(entry).findIndex((tab) => tab.sessionId === sessionId);
    if (index >= 0) {
      return index + 1;
    }
  }
  return null;
}

/**
 * Reads the ids of the running sessions from `GET /api/session/active` (its `data`).
 * @param data The response's `data` value.
 * @returns The ids of the sessions whose agent is running.
 */
export function parseActiveIds(data: unknown): Set<string> {
  return new Set(isRecord(data) ? Object.keys(data) : []);
}

/**
 * Tells whether a list response (`/form`, `/permission`) holds anything pending.
 * @param data The response's `data` value.
 * @returns True when the list has at least one item.
 */
export function hasPending(data: unknown): boolean {
  return Array.isArray(data) && data.length > 0;
}

/**
 * Reads the timestamps of a session from `GET /api/session/{id}` (its `data`).
 * @param data The response's `data` value.
 * @returns The times it reports; null for each one it does not.
 */
export function parseSessionTimes(data: unknown): SessionTimes {
  const time = isRecord(data) && isRecord(data.time) ? data.time : {};
  return { busy: numberOrNull(time.busy), idle: numberOrNull(time.idle), updated: numberOrNull(time.updated) };
}

/**
 * Maps what OpenCode reports about a session to a dashboard state. A session waiting on a
 * question or a permission still counts as running, so those win.
 * @param facts What the server says about the session.
 * @returns `blocked` for a pending permission, `waiting` for a pending question, else working or done.
 */
export function tabState(facts: TabFacts): AgentState {
  if (facts.hasPermission) {
    return 'blocked';
  }
  if (facts.hasForm) {
    return 'waiting';
  }
  return facts.running ? 'working' : 'done';
}

/**
 * When a tab entered a state, as far as OpenCode says: working since it went busy, done since
 * it went idle. A state with no known start (needs-you) reports `now`.
 * @param state The tab's state.
 * @param times The session's timestamps.
 * @param now The current time.
 * @returns Epoch milliseconds.
 */
export function stateStartOf(state: AgentState, times: SessionTimes, now: number): number {
  if (state === 'working') {
    return times.busy ?? now;
  }
  if (state === 'done') {
    return times.idle ?? times.updated ?? now;
  }
  return now;
}
