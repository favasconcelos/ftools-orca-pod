# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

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

[1.0.0]: https://github.com/favasconcelos/ftools-orca-pod/releases/tag/v1.0.0
