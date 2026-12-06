import type { Group } from './agent-state';
import { type Locale, resolveLocale } from './locale';
import type { AgentState } from './protocol';

/** Every text the panel, status bar and notifications show, for one language. */
export type Messages = {
  readonly agentFallback: string;
  readonly agentKindFallback: string;
  readonly allClear: string;
  readonly allFilter: string;
  readonly couldNotLoadAgents: (reason: string) => string;
  readonly couldNotOpen: (title: string, reason: string) => string;
  readonly doneCount: (count: number) => string;
  readonly emptyNoAgents: { readonly description: string; readonly title: string };
  readonly emptyNoMatch: { readonly description: string; readonly title: string };
  readonly filterAgents: string;
  readonly groups: Record<Group, string>;
  readonly listLabel: (group: string, project: string) => string;
  readonly loadingAgents: string;
  readonly needYouCount: (count: number) => string;
  readonly noAgentsYet: string;
  readonly noProject: string;
  readonly notifications: {
    readonly body: (workspace: string | null, titles: string) => string;
    readonly finishedTitle: (count: number) => string;
    readonly needsYouTitle: (count: number) => string;
  };
  readonly runningCount: (count: number) => string;
  readonly states: Record<AgentState, string>;
  readonly statusBar: {
    readonly done: (count: number) => string;
    readonly needYou: (count: number) => string;
    readonly noAgents: string;
    readonly running: (count: number) => string;
    readonly tooltip: (counts: { attention: number; done: number; running: number }) => string;
  };
  readonly truncatedList: string;
};

const ENGLISH: Messages = {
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

const SPANISH: Messages = {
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

const PORTUGUESE: Messages = {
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

const MESSAGES: Record<Locale, Messages> = {
  en: ENGLISH,
  'es-ES': SPANISH,
  'pt-BR': PORTUGUESE,
};

/**
 * The texts for Orca's UI language, falling back to English.
 * @param tag Orca's BCP-47 UI language.
 * @returns The matching text table.
 */
export function messagesFor(tag: string | undefined): Messages {
  return MESSAGES[resolveLocale(tag)];
}
