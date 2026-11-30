import type { AgentState } from '@/shared/protocol';

export type WorkspaceMeta = {
  id: string;
  name: string;
  project: string | null;
  branch: string | null;
  path: string;
};

export type RawAgent = {
  terminalId: string | null;
  title: string | null;
  agent: string | null;
  state: AgentState;
  stateStartedAt: number;
  sessionId?: string | null;
  task?: { title: string } | null;
};
