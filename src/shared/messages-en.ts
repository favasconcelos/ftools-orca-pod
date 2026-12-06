import type { Messages } from './messages';

export const ENGLISH_MESSAGES: Messages = {
  agentFallback: 'Agent',
  agentKindFallback: 'agent',
  allClear: 'All clear',
  allFilter: 'All',
  couldNotLoadAgents: (reason) => `Could not load agents: ${reason}`,
  couldNotOpen: (title, reason) => `Could not open ${title}: ${reason}`,
  doneCount: (count) => `${count} done`,
  emptyNoAgents: {
    description: 'Start an agent in any workspace and it shows up here.',
    title: 'No agents running',
  },
  emptyNoMatch: {
    description: 'No agent is in this state right now.',
    title: 'Nothing here',
  },
  filterAgents: 'Filter agents',
  groups: {
    attention: 'Needs you',
    done: 'Done',
    running: 'Running',
  },
  listLabel: (group, project) => `${group} · ${project}`,
  loadingAgents: 'Loading agents',
  needYouCount: (count) => `${count} need you`,
  noAgentsYet: 'No agents yet',
  noProject: 'No project',
  notifications: {
    body: (workspace, titles) => (workspace ? `${workspace}: ${titles}` : titles),
    finishedTitle: (count) => (count === 1 ? 'An agent finished' : `${count} agents finished`),
    needsYouTitle: (count) => (count === 1 ? 'An agent needs you' : `${count} agents need you`),
  },
  runningCount: (count) => `${count} running`,
  states: {
    blocked: 'Blocked',
    done: 'Finished',
    waiting: 'Waiting',
    working: 'Working',
  },
  statusBar: {
    done: (count) => `${count} done`,
    needYou: (count) => `${count} need you`,
    noAgents: 'No agents',
    running: (count) => `${count} running`,
    tooltip: ({ attention, done, running }) => `${attention} need you · ${running} running · ${done} done`,
  },
  truncatedList: 'Orca cut its workspace list short, so some agents may be missing.',
};
