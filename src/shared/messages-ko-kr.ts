import type { Messages } from './messages';

export const KOREAN_MESSAGES: Messages = {
  agentFallback: '에이전트',
  agentKindFallback: '에이전트',
  allClear: '모두 정상',
  allFilter: '전체',
  couldNotLoadAgents: (reason) => `에이전트를 불러오지 못했습니다: ${reason}`,
  couldNotOpen: (title, reason) => `${title}을(를) 열지 못했습니다: ${reason}`,
  doneCount: (count) => `${count}개 완료`,
  emptyNoAgents: {
    description: '워크스페이스에서 에이전트를 시작하면 여기에 표시됩니다.',
    title: '실행 중인 에이전트 없음',
  },
  emptyNoMatch: {
    description: '현재 이 상태인 에이전트가 없습니다.',
    title: '표시할 항목 없음',
  },
  filterAgents: '에이전트 필터',
  groups: {
    attention: '확인 필요',
    done: '완료',
    running: '실행 중',
  },
  listLabel: (group, project) => `${group} · ${project}`,
  loadingAgents: '에이전트 불러오는 중',
  needYouCount: (count) => `${count}개 확인 필요`,
  noAgentsYet: '아직 에이전트 없음',
  noProject: '프로젝트 없음',
  notifications: {
    body: (workspace, titles) => (workspace ? `${workspace}: ${titles}` : titles),
    finishedTitle: (count) => (count === 1 ? '에이전트 하나가 완료되었습니다' : `에이전트 ${count}개가 완료되었습니다`),
    needsYouTitle: (count) => (count === 1 ? '에이전트 하나가 확인을 기다립니다' : `에이전트 ${count}개가 확인을 기다립니다`),
  },
  runningCount: (count) => `${count}개 실행 중`,
  states: {
    blocked: '차단됨',
    done: '완료됨',
    waiting: '대기 중',
    working: '작업 중',
  },
  statusBar: {
    done: (count) => `${count}개 완료`,
    needYou: (count) => `${count}개 확인 필요`,
    noAgents: '에이전트 없음',
    running: (count) => `${count}개 실행 중`,
    tooltip: ({ attention, done, running }) => `${attention}개 확인 필요 · ${running}개 실행 중 · ${done}개 완료`,
  },
  truncatedList: 'Orca가 워크스페이스 목록을 줄여 일부 에이전트가 표시되지 않았을 수 있습니다.',
};
