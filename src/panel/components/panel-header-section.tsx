import { Heading, type OrcaNode, Row, Stack, Text } from 'orca';

import type { Messages } from '@/shared/messages';
import type { Counts } from '@/shared/row-counts';

/**
 * The panel title over a one-line summary: what needs the person, then what runs and is done.
 * @param props Component props.
 * @param props.counts Agent counts per group.
 * @param props.messages The panel's texts.
 * @returns The header.
 */
export function PanelHeader({ counts, messages }: { counts: Counts; messages: Messages }): OrcaNode {
  const rest = [counts.running > 0 ? messages.runningCount(counts.running) : null, counts.done > 0 ? messages.doneCount(counts.done) : null].filter(Boolean).join(' · ');
  return (
    <Stack gap="none">
      <Heading level={3}>pod</Heading>
      {counts.total === 0 ? (
        <Text muted size="xs">
          {messages.noAgentsYet}
        </Text>
      ) : (
        <Row gap="xs" wrap>
          {counts.attention > 0 ? (
            <Text size="xs" tone="warning" weight="semibold">
              {messages.needYouCount(counts.attention)}
            </Text>
          ) : (
            <Text size="xs" tone="success" weight="semibold">
              {messages.allClear}
            </Text>
          )}
          {rest ? (
            <Text muted size="xs">
              · {rest}
            </Text>
          ) : null}
        </Row>
      )}
    </Stack>
  );
}
