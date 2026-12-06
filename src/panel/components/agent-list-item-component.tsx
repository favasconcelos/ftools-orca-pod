import { ListItem, type OrcaNode, RelativeTime, Row, Text } from 'orca';

import { STATE_TONE } from '@/panel/agent-presentation';
import { focusAgent } from '@/panel/focus-agent-action';
import type { Messages } from '@/shared/messages';
import type { AgentRow } from '@/shared/protocol';
import { rowLocation, rowTitle } from '@/shared/row-format';

import { AgentKind } from './agent-kind-component';

/**
 * One agent: title, location, then its state in the state's colour with the time in it and the
 * agent kind; pressing it switches to it.
 * @param props Component props.
 * @param props.messages The panel's texts.
 * @param props.row The agent to show.
 * @returns The list item.
 */
export function AgentListItem({ messages, row }: { messages: Messages; row: AgentRow }): OrcaNode {
  const tone = STATE_TONE[row.state];
  return (
    <ListItem description={rowLocation(row)} onPress={() => focusAgent(row, messages)} title={rowTitle(row, messages.agentFallback)}>
      <Row align="center" gap="xs">
        <Text size="xs" tone={tone} weight="semibold">
          {messages.states[row.state]} <RelativeTime at={row.stateStartedAt} format={row.state === 'done' ? 'long' : 'duration'} tone={tone} />
        </Text>
        <Text muted size="xs">
          ·
        </Text>
        <AgentKind agent={row.agent} fallback={messages.agentKindFallback} />
      </Row>
    </ListItem>
  );
}
