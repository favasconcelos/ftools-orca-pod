import { defineCheck } from 'orca/testing';

const MINUTE = 60_000;
const NOW = Date.now();

const row = (key, project, workspaceName, branch, agent, state, minutesAgo, title) => ({
  agent,
  branch,
  key: `${workspaceName}:${key}`,
  project,
  state,
  stateStartedAt: NOW - minutesAgo * MINUTE,
  task: null,
  terminalId: key,
  title,
  workspaceId: workspaceName,
  workspaceName,
});

const rows = [
  row('t1', 'shop', 'checkout', 'feat/apple-pay', 'claude', 'blocked', 7, 'Add Apple Pay to checkout'),
  row('t2', 'billing-api', 'invoices', 'fix/rounding', 'codex', 'waiting', 3, 'Fix invoice rounding'),
  row('t3', 'shop', 'search', 'feat/facets', 'opencode', 'working', 12, 'Faceted product search'),
  row('t4', 'shop', 'cart', 'refactor/cart-store', 'cursor', 'working', 4, 'Move the cart to a store'),
  row('t5', 'docs-site', 'landing', 'docs/landing', 'gemini', 'working', 21, 'Rewrite the landing page'),
  row('t6', 'billing-api', 'webhooks', 'feat/retries', 'copilot', 'done', 15, 'Retry failed webhooks'),
  row('t7', 'docs-site', 'api-ref', 'docs/api-ref', 'claude', 'done', 42, 'Generate the API reference'),
];

const snapshot = { rows, truncated: false, updatedAt: NOW };

export default defineCheck({
  empty: {},
  all: { requests: { 'agents.snapshot': snapshot } },
  'needs you': { persisted: { plugin: { filter: 'attention' } }, requests: { 'agents.snapshot': snapshot } },
  running: { persisted: { plugin: { filter: 'running' } }, requests: { 'agents.snapshot': snapshot } },
});
