# Pod (Orca plugin)

Global standards live in `~/.local/share/standards-cli/CODE_STANDARDS.md`. Values below are specific to this repo.

## Layout

```
src/shared/   types and pure helpers used by both sides (protocol, state grouping, counts, formatting)
src/worker/   non-UI: runs in Orca's Node worker (`main`). Services call the host API.
src/panel/    UI: runs in Orca's hidden panel module (`entry`). Components live in components/.
tests/        mirrors src/ one to one (*.spec.ts); tests/fixtures/ holds shared builders
dist/         build output, committed
types/orca/   Orca's plugin typings, vendored so CI can typecheck and build; refresh with `npm run types:sync`
```

Files are kebab-case with a role suffix (`-service`, `-component`, `-section`, `-page`, `-action`). Imports use the `@/` alias for `src/` and `~/` for `tests/`; relative imports are only for same-directory siblings (Biome rejects `../`).

## Build

Orca loads plugin code without a bundler, so aliases only work through one: `tsdown.config.ts` (tsdown) bundles `src/panel/panel-page.tsx` to `dist/panel.js` and `src/worker/worker-main.ts` to `dist/worker.js`, which the manifest points at. `dist/` is committed because plugins install from Git; run `npm run build` after any `src/` change and commit the result.

Tests are `tests/**/*.spec.ts(x)`. `npm run test` bundles them into `compiled-tests/` (git-ignored; Orca's runner skips `out`, `dist` and dot-folders) and runs `orca plugin test .` on that output, because Orca's runner cannot resolve aliases in source files.

## Orca constraints that override the standards

- `panel-page.tsx` (default component + `setup`) and `worker-main.ts` (default `activate` + `deactivate`) must use the exports Orca looks for; Biome allows default exports only there and in `tsdown.config.ts`.
- `orca plugin check` runs against the bundle, so it only smoke-tests that `dist/panel.js` renders; scenario coverage lives in `tests/`.
- Panel code cannot use hooks, timers or the network; keep state in atoms (`panel-atoms.ts`).
- Worker `activate` runs on every plugin enable (status bar item keeps it alive); keep it cheap and failure-isolated.

## Commands

```sh
npm install
npm run lint         # biome check
npm run typecheck    # tsc -p .
npm run build        # bundle src/ into dist/
npm run test         # bundle tests/ and run them with orca plugin test
npm run check        # orca plugin check . (smoke-renders dist/panel.js)
npm run validate     # orca plugin validate .
npm run verify       # all of the above, in order
npm run build:watch  # rebuild dist/ on change
npm run types:sync   # regenerate types/orca from the installed Orca (do this after upgrading Orca)
npm run dev          # build, then orca plugin dev watch . (asks for approval)
```

Node 24 (`.nvmrc`), matching the Node Orca's workers run on; tooling works on 22+. Installs use npm with `.npmrc`: exact versions, no lifecycle scripts, 7-day release age.
