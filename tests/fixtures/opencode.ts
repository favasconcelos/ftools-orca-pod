export type TabSpec = { id: string; title: string };

/**
 * Builds the text of OpenCode's `tabs.json` with the given tabs open in one directory.
 * @param directory The directory the TUI was started in.
 * @param tabs The open tabs, in order.
 * @returns The file's text.
 */
export function tabsFile(directory: string, tabs: readonly TabSpec[]): string {
  const entries = tabs.map((tab) =>
    Object.fromEntries([
      ['sessionID', tab.id],
      ['title', tab.title],
    ]),
  );
  return JSON.stringify({ cwd: { [directory]: { tabs: entries, unread: {} } }, global: { tabs: [], unread: {} } });
}

/**
 * Builds the `data` of `GET /api/session/active` for the given running sessions.
 * @param ids The running session ids.
 * @returns The map OpenCode answers with.
 */
export function activeData(ids: readonly string[]): Record<string, { type: string }> {
  return Object.fromEntries(ids.map((id) => [id, { type: 'running' }]));
}
