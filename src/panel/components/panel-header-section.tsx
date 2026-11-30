import { Heading, type OrcaNode, Row, Stack, Text } from 'orca';

import type { Counts } from '@/shared/row-counts';

/**
 * The panel title over a one-line summary: what needs the person, then what runs and is done.
 * @param props Component props.
 * @param props.counts Agent counts per group.
 * @returns The header.
 */
export function PanelHeader({ counts }: { counts: Counts }): OrcaNode {
  const rest = [counts.running > 0 ? `${counts.running} running` : null, counts.done > 0 ? `${counts.done} done` : null].filter(Boolean).join(' · ');
  return (
    <Stack gap="none">
      <Heading level={3}>pod</Heading>
      {counts.total === 0 ? (
        <Text muted size="xs">
          No agents yet
        </Text>
      ) : (
        <Row gap="xs" wrap>
          {counts.attention > 0 ? (
            <Text size="xs" tone="warning" weight="semibold">
              {counts.attention} need you
            </Text>
          ) : (
            <Text size="xs" tone="success" weight="semibold">
              All clear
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
