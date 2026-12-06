import { Box, Image, type OrcaNode, Text } from 'orca';

/** Orca's smallest `Image` size is 48px, so the logo is sized by the box around it. */
const ICON_SIZE = 16;

const ICON_FILE: Record<string, string> = {
  claude: 'claude',
  codex: 'codex',
  copilot: 'copilot',
  cursor: 'cursor',
  gemini: 'gemini',
  opencode: 'opencode',
};

/**
 * The agent kind: its logo when the plugin ships one, otherwise its name.
 * @param props Component props.
 * @param props.agent The agent kind Orca reported.
 * @param props.fallback Label when Orca reported no kind.
 * @returns The logo or the name.
 */
export function AgentKind({ agent, fallback }: { agent: string | null; fallback: string }): OrcaNode {
  const name = agent ?? fallback;
  const file = ICON_FILE[name.toLowerCase()];
  if (!file) {
    return (
      <Text muted size="xs">
        {name}
      </Text>
    );
  }
  return (
    <Box shrink={false} width={ICON_SIZE}>
      <Image alt={name} size="full" src={`assets/agents/${file}.png`} />
    </Box>
  );
}
