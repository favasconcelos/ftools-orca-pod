import type { Group } from './agent-state';
import { type Locale, resolveLocale } from './locale';
import { ENGLISH_MESSAGES } from './messages-en';
import { SPANISH_MESSAGES } from './messages-es-es';
import { KOREAN_MESSAGES } from './messages-ko-kr';
import { PORTUGUESE_MESSAGES } from './messages-pt-br';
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

const MESSAGES: Record<Locale, Messages> = {
  en: ENGLISH_MESSAGES,
  'es-ES': SPANISH_MESSAGES,
  'ko-KR': KOREAN_MESSAGES,
  'pt-BR': PORTUGUESE_MESSAGES,
};

/**
 * The texts for Orca's UI language, falling back to English.
 * @param tag Orca's BCP-47 UI language.
 * @returns The matching text table.
 */
export function messagesFor(tag: string | undefined): Messages {
  return MESSAGES[resolveLocale(tag)];
}
