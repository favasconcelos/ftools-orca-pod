import type { Tone } from 'orca';

import type { Group } from '@/shared/agent-state';
import type { AgentState } from '@/shared/protocol';

export const GROUPS: readonly Group[] = ['attention', 'running', 'done'];

export const GROUP_TONE: Record<Group, Tone> = {
  attention: 'warning',
  done: 'success',
  running: 'accent',
};

export const STATE_TONE: Record<AgentState, Tone> = {
  blocked: 'warning',
  done: 'success',
  waiting: 'warning',
  working: 'accent',
};
