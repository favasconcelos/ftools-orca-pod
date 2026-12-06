import type { Messages } from './messages';

export const PORTUGUESE_MESSAGES: Messages = {
  agentFallback: 'Agente',
  agentKindFallback: 'agente',
  allClear: 'Tudo em dia',
  allFilter: 'Todos',
  couldNotLoadAgents: (reason) => `Não foi possível carregar os agentes: ${reason}`,
  couldNotOpen: (title, reason) => `Não foi possível abrir ${title}: ${reason}`,
  doneCount: (count) => `${count} ${count === 1 ? 'concluído' : 'concluídos'}`,
  emptyNoAgents: {
    description: 'Inicie um agente em qualquer espaço de trabalho e ele aparecerá aqui.',
    title: 'Nenhum agente em execução',
  },
  emptyNoMatch: {
    description: 'Nenhum agente está neste estado no momento.',
    title: 'Nada aqui',
  },
  filterAgents: 'Filtrar agentes',
  groups: {
    attention: 'Precisa de você',
    done: 'Concluídos',
    running: 'Em execução',
  },
  listLabel: (group, project) => `${group} · ${project}`,
  loadingAgents: 'Carregando agentes',
  needYouCount: (count) => `${count} ${count === 1 ? 'precisa' : 'precisam'} de você`,
  noAgentsYet: 'Nenhum agente ainda',
  noProject: 'Sem projeto',
  notifications: {
    body: (workspace, titles) => (workspace ? `${workspace}: ${titles}` : titles),
    finishedTitle: (count) => (count === 1 ? 'Um agente finalizou' : `${count} agentes finalizaram`),
    needsYouTitle: (count) => (count === 1 ? 'Um agente precisa de você' : `${count} agentes precisam de você`),
  },
  runningCount: (count) => `${count} em execução`,
  states: {
    blocked: 'Bloqueado',
    done: 'Finalizado',
    waiting: 'Aguardando',
    working: 'Trabalhando',
  },
  statusBar: {
    done: (count) => `${count} ${count === 1 ? 'concluído' : 'concluídos'}`,
    needYou: (count) => `${count} ${count === 1 ? 'precisa' : 'precisam'} de você`,
    noAgents: 'Nenhum agente',
    running: (count) => `${count} em execução`,
    tooltip: ({ attention, done, running }) =>
      `${attention} ${attention === 1 ? 'precisa' : 'precisam'} de você · ${running} em execução · ${done} ${done === 1 ? 'concluído' : 'concluídos'}`,
  },
  truncatedList: 'O Orca encurtou a lista de espaços de trabalho, então alguns agentes podem estar faltando.',
};
