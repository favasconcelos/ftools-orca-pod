const DEFAULT_LEADER = 'ctrl+x';
const MAX_TAB_SHORTCUT = 10;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The keys a keybind lists: undefined when the config does not set it, empty when it is disabled. */
function alternatives(binding: unknown): string[] | undefined {
  if (binding === undefined) {
    return undefined;
  }
  if (binding === false) {
    return [];
  }
  if (Array.isArray(binding)) {
    return binding.flatMap((entry) => alternatives(entry) ?? []);
  }
  const text = isRecord(binding) ? binding.key : binding;
  if (typeof text !== 'string') {
    return [];
  }
  return text
    .split(',')
    .map((key) => key.trim().toLowerCase())
    .filter((key) => key !== '' && key !== 'none');
}

/** The byte a terminal sends for `ctrl+space` or `ctrl+<letter>`; other keys have no single byte. */
function controlByte(key: string | undefined): string | null {
  if (key === 'ctrl+space') {
    return '\u0000';
  }
  const letter = key === undefined ? null : /^ctrl\+([a-z])$/.exec(key)?.[1];
  return letter ? String.fromCharCode(letter.charCodeAt(0) - 96) : null;
}

/**
 * Builds the keystrokes that make OpenCode's TUI show its Nth session tab: the leader key
 * followed by the digit, which is how `session.tab.select.N` is bound unless `cli.json` says
 * otherwise. Gives up, rather than guessing, when the config moves that binding or sets a
 * leader that is not a single control key.
 * @param configText The text of OpenCode's `cli.json`, or null when there is none.
 * @param position The tab's place in the strip, counting from 1.
 * @returns The text to type into the terminal, or null when there is no safe way to do it.
 */
export function tabSelectKeys(configText: string | null, position: number): string | null {
  if (!Number.isInteger(position) || position < 1 || position > MAX_TAB_SHORTCUT) {
    return null;
  }
  let config: unknown = {};
  if (configText !== null) {
    try {
      config = JSON.parse(configText);
    } catch {
      return null;
    }
  }
  const keybinds = isRecord(config) && isRecord(config.keybinds) ? config.keybinds : {};
  const digit = position === MAX_TAB_SHORTCUT ? '0' : String(position);
  const binding = alternatives(keybinds[`session.tab.select.${position}`]) ?? [`<leader>${digit}`];
  if (!binding.includes(`<leader>${digit}`)) {
    return null;
  }
  const leader = controlByte((alternatives(keybinds.leader) ?? [DEFAULT_LEADER])[0]);
  return leader === null ? null : `${leader}${digit}`;
}
