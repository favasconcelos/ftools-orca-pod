import { Badge, Box, List, type OrcaNode, Row, Stack, Text } from 'orca';

import { GROUP_TONE } from '@/panel/agent-presentation';
import type { Group } from '@/shared/agent-state';
import type { Messages } from '@/shared/messages';
import { groupByProject } from '@/shared/project-groups';
import type { AgentRow } from '@/shared/protocol';

import { AgentListItem } from './agent-list-item-component';

/**
 * The agents of one group: a header band in the group's colour with its count, then the rows
 * on the plain surface. Renders nothing when the group is empty.
 * @param props Component props.
 * @param props.group The group the rows belong to.
 * @param props.messages The panel's texts.
 * @param props.rows The rows to list.
 * @returns The section, or null.
 */
export function AgentGroup({ group, messages, rows }: { group: Group; messages: Messages; rows: AgentRow[] }): OrcaNode {
  if (rows.length === 0) {
    return null;
  }
  const tone = GROUP_TONE[group];
  const title = messages.groups[group];
  return (
    <Stack gap="xs">
      <Box background={tone} paddingX="sm" paddingY="xs" radius="sm">
        <Row align="center" justify="between">
          <Text size="sm" tone={tone} weight="semibold">
            {title}
          </Text>
          <Badge tone={tone}>{rows.length}</Badge>
        </Row>
      </Box>
      {groupByProject(rows, messages.noProject).map((project) => (
        <Stack gap="none" key={project.name}>
          <Box paddingX="sm" paddingY="xs">
            <Text muted size="xs" weight="semibold">
              {project.name}
            </Text>
          </Box>
          <List label={messages.listLabel(title, project.name)}>
            {project.rows.map((row) => (
              <AgentListItem key={row.key} messages={messages} row={row} />
            ))}
          </List>
        </Stack>
      ))}
    </Stack>
  );
}
