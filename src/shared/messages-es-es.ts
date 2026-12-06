import type { Messages } from './messages';

export const SPANISH_MESSAGES: Messages = {
  agentFallback: 'Agente',
  agentKindFallback: 'agente',
  allClear: 'Todo en orden',
  allFilter: 'Todos',
  couldNotLoadAgents: (reason) => `No se pudieron cargar los agentes: ${reason}`,
  couldNotOpen: (title, reason) => `No se pudo abrir ${title}: ${reason}`,
  doneCount: (count) => `${count} ${count === 1 ? 'finalizado' : 'finalizados'}`,
  emptyNoAgents: {
    description: 'Inicia un agente en cualquier espacio de trabajo y aparecerá aquí.',
    title: 'No hay agentes en ejecución',
  },
  emptyNoMatch: {
    description: 'Ningún agente está en este estado ahora mismo.',
    title: 'No hay nada aquí',
  },
  filterAgents: 'Filtrar agentes',
  groups: {
    attention: 'Te necesita',
    done: 'Finalizados',
    running: 'En ejecución',
  },
  listLabel: (group, project) => `${group} · ${project}`,
  loadingAgents: 'Cargando agentes',
  needYouCount: (count) => `${count} ${count === 1 ? 'te necesita' : 'te necesitan'}`,
  noAgentsYet: 'Aún no hay agentes',
  noProject: 'Sin proyecto',
  notifications: {
    body: (workspace, titles) => (workspace ? `${workspace}: ${titles}` : titles),
    finishedTitle: (count) => (count === 1 ? 'Un agente ha terminado' : `${count} agentes han terminado`),
    needsYouTitle: (count) => (count === 1 ? 'Un agente te necesita' : `${count} agentes te necesitan`),
  },
  runningCount: (count) => `${count} en ejecución`,
  states: {
    blocked: 'Bloqueado',
    done: 'Finalizado',
    waiting: 'Esperando',
    working: 'Trabajando',
  },
  statusBar: {
    done: (count) => `${count} ${count === 1 ? 'finalizado' : 'finalizados'}`,
    needYou: (count) => `${count} ${count === 1 ? 'te necesita' : 'te necesitan'}`,
    noAgents: 'Ningún agente',
    running: (count) => `${count} en ejecución`,
    tooltip: ({ attention, done, running }) =>
      `${attention} ${attention === 1 ? 'te necesita' : 'te necesitan'} · ${running} en ejecución · ${done} ${done === 1 ? 'finalizado' : 'finalizados'}`,
  },
  truncatedList: 'Orca acortó la lista de espacios de trabajo, así que puede que falten agentes.',
};
