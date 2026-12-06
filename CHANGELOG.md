# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.2.0] - 2026-12-06

### Added

- The panel, status bar and notifications follow Orca's UI language. English, Brazilian Portuguese (`pt-BR`), Spanish (`es-ES`) and Korean (`ko-KR`) are included; any other language falls back to English.

## [1.1.1] - 2026-11-30

### Fixed

- A row stayed on the dashboard for up to a minute after its terminal was closed. Pod now also listens for Orca's `workspace.changed` event and refreshes that workspace right away. This adds the `workspace.changed` event, so Orca may ask you to approve the update.

## [1.1.0] - 2026-11-30

### Added

- One row per OpenCode session tab, each with its own state (running, waiting on a question, blocked on a permission, done), instead of a single row that follows the focused tab. Pod reads OpenCode's `tabs.json` and asks its local server through `opencode api`; without them it keeps showing the one row Orca reports.
- Pressing an OpenCode tab row also switches OpenCode to that tab, by typing its select shortcut (your leader key plus the tab number, read from `cli.json`) into the terminal. This adds the `terminal:send` capability, so Orca asks you to approve the update.

## [1.0.0] - 2026-11-30

### Added

- Right-sidebar panel listing every agent across all workspaces, grouped as Needs you, Running and Done, with rows clustered by project.
- Filter tabs (All, Needs you, Running, Done); the selected tab persists across restarts.
- Press a row to focus that agent's terminal, falling back to opening its workspace.
- Agent logos for Claude, Codex, Copilot, Cursor, Gemini and OpenCode; other agents show their name.
- Status bar item that summarises the counts and toggles the right sidebar.
- Optional desktop notifications when an agent needs you or finishes, controlled from the plugin settings.
- Store listing assets: plugin icon, cover and screenshots.

### Changed

- Renamed from "Agent Dashboard" to "Pod".

[1.2.0]: https://github.com/favasconcelos/ftools-orca-pod/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/favasconcelos/ftools-orca-pod/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/favasconcelos/ftools-orca-pod/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/favasconcelos/ftools-orca-pod/releases/tag/v1.0.0
