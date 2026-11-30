import type { AgentState } from './protocol';

export type Group = 'attention' | 'running' | 'done';

/**
 * Buckets an agent state; `blocked` and `waiting` both mean the agent needs a person.
 * @param state The agent state reported by Orca.
 * @returns The dashboard group the state belongs to.
 */
export function groupOf(state: AgentState): Group {
  if (state === 'blocked' || state === 'waiting') {
    return 'attention';
  }
  return state === 'working' ? 'running' : 'done';
}
