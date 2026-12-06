<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/ftools-glyph-on-dark.svg">
    <img src=".github/brand/ftools-glyph-on-light.svg" alt="ftools" height="64">
  </picture>
</p>

# Pod

An Orca plugin: a right-sidebar panel that lists every agent across all workspaces, grouped as **Needs you** (blocked or waiting), **Running** and **Done**. Press a row to jump to that agent's terminal. A status bar item summarises the same counts, and optional desktop notifications fire when an agent needs you or finishes.

The panel, status bar and notifications follow Orca's UI language. English, Brazilian Portuguese (`pt-BR`), Spanish (`es-ES`) and Korean (`ko-KR`) are included; other languages fall back to English.

<p align="center">
  <img src="images/screenshot-overview.png" alt="The Pod panel with seven agents grouped as Needs you, Running and Done, each cluster under its project name." width="49%">
  <img src="images/screenshot-light.png" alt="The Pod panel in Orca's light theme with all agents listed." width="49%">
</p>

## Install

From the Orca plugin directory, or from Git:

```sh
orca plugin install favasconcelos/ftools-orca-pod
```

Pod runs its own worker, so Orca asks you to approve it. What it asks for and why is in [docs/store-listing.md](docs/store-listing.md#access-pod-asks-for).

## How it works

- `src/worker/` joins `workspace.list` with `agents.list` per workspace into one snapshot (`agent-collector-service`). `agent.status.changed` re-reads only the workspace that changed; workspace create/remove and a 60 s timer trigger a full refresh (`agent-sync-service`, `refresh-scheduler-service`). It posts the snapshot to open panels, updates the status bar (`status-bar-service`) and sends notifications (`notifier-service`).
- OpenCode's TUI can hold several session tabs in one terminal, which Orca reports as a single agent that follows the focused tab. When a workspace has one OpenCode terminal with more than one tab open, the collector replaces that row with one row per tab (`opencode-tabs-service`): the tab list comes from OpenCode's `tabs.json`, and each tab's state from `opencode api` (`/api/session/active` for running, `/form` and `/permission` for a pending question or permission, which win over running). If OpenCode cannot be read, the single Orca row stays. Pressing a tab row focuses the terminal and then types OpenCode's `session.tab.select.N` shortcut into it (`opencode-tab-focus-service`, `opencode-keys`): the leader key from `cli.json` (default `ctrl+x`, a `ctrl+space` or `ctrl+<letter>` leader is understood) followed by the tab's number, looked up in `tabs.json` when pressed. If the config moves that binding, nothing is typed.
- `src/panel/` draws the snapshot with Orca components (a tinted header band per group, rows clustered under a project label, filter tabs; agent logos come from `assets/agents/*.png`, since Orca's `Image` takes PNG, JPEG or WebP only, and an agent without a logo shows its name) and calls `agents.focus` on press (`terminal.focus`, falling back to `workspace.open`).
- `src/shared/` holds the panel/worker contract (`protocol.ts`) and pure helpers. `tests/` mirrors `src/`.

See `AGENTS.md` for the layout rules and the Orca constraints behind them.

Needs Orca >= 1.4.260. Capabilities: `agent:read`, `workspace:read`, `workspace:write`, `notifications:show`, `settings:own`, `terminal:send`.

## Develop

```sh
npm install
npm run verify   # lint, typecheck, tests, build, panel check, manifest validation
npm run dev      # build, load into Orca, stream logs; asks for approval
npm run build:watch   # in a second terminal, to rebuild dist/ on save
```

Releasing and the store listing are documented in [docs/releasing.md](docs/releasing.md) and [docs/store-listing.md](docs/store-listing.md).

## License

[MIT](LICENSE)
