import { tabPosition } from './opencode-data';
import { tabSelectKeys } from './opencode-keys';
import type { OpenCodeSource } from './opencode-source-service';

/**
 * Makes OpenCode's TUI, running in a terminal, show one of its session tabs by typing the
 * shortcut that selects it. Looks the tab up when called, so a tab moved since the last
 * refresh is still the right one.
 * @param source Where OpenCode's tab file and config are read from.
 * @param send Types text into a terminal and says whether Orca accepted it.
 * @param target The terminal running OpenCode and the session whose tab to show.
 * @param target.terminalId The terminal to type into.
 * @param target.sessionId The session to show.
 * @returns Whether the keys were sent; false when the tab or its shortcut is unknown.
 */
export async function selectOpenCodeTab(
  source: OpenCodeSource,
  send: (terminalId: string, text: string) => Promise<boolean>,
  target: { terminalId: string; sessionId: string },
): Promise<boolean> {
  const position = tabPosition(await source.readTabs(), target.sessionId);
  if (position === null) {
    return false;
  }
  const keys = tabSelectKeys(await source.readConfig(), position);
  return keys === null ? false : send(target.terminalId, keys);
}
