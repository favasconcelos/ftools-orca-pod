export type AgentState = 'working' | 'blocked' | 'waiting' | 'done';

export type AgentRow = {
  key: string;
  workspaceId: string;
  workspaceName: string;
  project: string | null;
  branch: string | null;
  terminalId: string | null;
  /** The OpenCode session this row stands for, when it is one tab of a terminal; null otherwise. */
  tabSessionId: string | null;
  title: string | null;
  agent: string | null;
  state: AgentState;
  stateStartedAt: number;
  task: string | null;
};

export type Snapshot = {
  rows: AgentRow[];
  updatedAt: number;
  truncated: boolean;
};

declare module 'orca' {
  interface PluginRequests {
    /** Every agent across all workspaces; loads them first when the worker has none yet. */
    'agents.snapshot': { output: Snapshot };
    'agents.focus': {
      input: { terminalId: string | null; workspaceId: string; tabSessionId: string | null };
      output: { focused: boolean };
    };
    /** Orca's UI language, so the worker can write the status bar and notifications in it. */
    'ui.locale': { input: { locale: string }; output: { ok: true } };
  }
  interface PluginPanelEvents {
    /** Posted to every open panel when any agent changes. */
    'agents.changed': Snapshot;
  }
}
