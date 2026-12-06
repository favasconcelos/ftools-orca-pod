# Store listing

Everything the Orca plugin directory shows for Pod, and how to regenerate it. Reference for the manifest fields and image rules; the release steps are in [releasing.md](releasing.md).

## Listing copy

| Field        | Value                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Name         | Pod                                                                                                                                  |
| Description  | A right-sidebar dashboard of every running agent: see what needs you, what is running and what is done, and jump to it in one click. |
| UI languages | English, Brazilian Portuguese, Spanish (Spain), Korean; other Orca languages fall back to English.                                   |
| License      | MIT                                                                                                                                  |
| Author       | Felipe Vasconcelos                                                                                                                   |
| Repository   | https://github.com/favasconcelos/ftools-orca-pod                                                                                     |
| Minimum Orca | 1.4.260                                                                                                                              |
| Execution    | `trusted-worker` (full access; runs its own Node worker)                                                                             |

## Access Pod asks for

Pod runs its own worker, so Orca asks for approval on install. Each capability has one reason.

| Capability           | Why                                                                     |
| -------------------- | ----------------------------------------------------------------------- |
| `agent:read`         | List agents and follow their status changes.                            |
| `workspace:read`     | Join each agent with its workspace name, branch and project.            |
| `workspace:write`    | Focus an agent's terminal, or open its workspace, when you press a row. |
| `notifications:show` | Optional desktop notifications when an agent needs you or finishes.     |
| `settings:own`       | Read the two notification settings.                                     |
| `terminal:send`      | Switch OpenCode to the tab you pressed, by typing its shortcut.         |

Pod makes no network requests and does not read terminal content. The only thing it keeps is the selected filter tab, in Orca's plugin storage.

When a workspace has more than one OpenCode tab open, Pod also reads OpenCode's own state so each tab gets its own row: it reads OpenCode's `tabs.json` (the tab list, under `$XDG_STATE_HOME/opencode/latest/tui/`, default `~/.local/state`) and runs `opencode api` to ask your local OpenCode server which sessions are running or waiting on you. It only reads, and talks to nothing outside your machine. Without OpenCode, or if it cannot be read, Pod shows the one row Orca reports.

Pressing a row for an OpenCode tab focuses its terminal and then types OpenCode's own shortcut for that tab (your leader key followed by the tab's number, taken from OpenCode's `cli.json`) into it. That is the only text Pod ever types into a terminal. If the shortcut was remapped to something Pod cannot work out, it only focuses the terminal.

## Settings

| Key               | Default | Effect                                                  |
| ----------------- | ------- | ------------------------------------------------------- |
| `notifyAttention` | on      | Notify when an agent becomes blocked or starts waiting. |
| `notifyDone`      | off     | Notify when an agent finishes.                          |

## Image requirements

Set by Orca's manifest rules. Orca's `validate` and the release workflow both fail when a named file is missing.

| Asset       | Manifest key                                                    | Size                                    | Limits                                             | File                      |
| ----------- | --------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------- | ------------------------- |
| Icon        | `icon`                                                          | 256 x 256, square                       | PNG, at most 256 KB                                | `assets/icon.png`         |
| Cover       | `cover.path`, `cover.alt`                                       | 1600 x 1000 (16:10), at least 800 x 500 | PNG, at most 1 MB                                  | `images/cover.png`        |
| Screenshots | `screenshots[]` with `path`, `alt`, optional `caption`, `theme` | 1600 x 1000, at least 1280 x 800        | PNG, at most 1.5 MB each, at most 6, 8 MB in total | `images/screenshot-*.png` |

Alt text is required for the cover and every screenshot.

## Brand

Images use the ftools brand: Black `#000000`, Bone `#DBDBDC`, Grey `#8B8B8D` and JetBrains Mono. The icon is exported from the ftools brand assets, never redrawn. Do not combine the mark with any other company's trademarks.

## Screenshots

Panel screenshots come from the scenarios in `dist/panel.check.ts`, which use made-up projects and branches, so nothing real appears in public images. The scenarios run against a stand-in host, so they never touch your live panel.

1. Minimize or hide Orca's window; `orca plugin shot` refuses to draw a scenario in a visible window.
2. Capture each scenario at the panel width you want, in both themes:

   ```sh
   orca plugin shot . --scenario all --theme dark --width 380 --out .orca/shots/all-dark.png
   orca plugin shot . --scenario all --theme light --width 380 --out .orca/shots/all-light.png
   orca plugin shot . --scenario "needs you" --theme dark --width 380 --out .orca/shots/needs-dark.png
   orca plugin shot . --scenario running --theme light --width 380 --out .orca/shots/running-light.png
   ```
3. A panel capture is a narrow strip, below the 1280 x 800 minimum. `scripts/compose-store-images.py` places each capture on a 1600 x 1000 brand canvas with a short caption and writes `images/cover.png` and `images/screenshot-*.png`. Edit the captions in that script. It needs `rsvg-convert` (`brew install librsvg`).
4. Check sizes with `sips -g pixelWidth -g pixelHeight images/*.png` and `ls -l images`.

Agent logos in the panel are third-party marks used only to identify the agent in a row. Pod is not affiliated with or endorsed by any of them.
