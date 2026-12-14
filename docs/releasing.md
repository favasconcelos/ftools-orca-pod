# Releasing Pod

How to ship a new version of Pod to the Orca plugin directory. There is no form or review queue: the directory lists the newest `vX.Y.Z` tag of any public GitHub repository that has the `orca-plugin` topic and passes Orca's validator.

## Before you start

- The working tree is clean and you are on `main`.
- `npm run verify` passes. It runs lint, typecheck, tests, the build, the panel smoke render (including the scenarios in `dist/panel.check.ts`) and manifest validation. Tests, the smoke render and validation need the `orca` CLI, so they run locally; CI covers lint, typecheck, build and the `dist/` drift check. Typecheck and build use the vendored typings in `types/orca/`; after upgrading Orca, run `npm run types:sync` and commit the result.
- Orca's window is hidden or minimized if you need to regenerate screenshots (see [store-listing.md](store-listing.md)).

## Release steps

1. **Pick the version.** Use [Semantic Versioning](https://semver.org/): patch for fixes, minor for features, major for breaking changes to settings or capabilities. Adding a capability or raising `execution` makes Orca ask users to approve again, so treat it as at least a minor.
2. **Bump it in three places**, all to the same value:
   - `orca-plugin.json` (`version`)
   - `package.json` (`version`)
   - `package-lock.json` (top-level `version` and `packages[""].version`)
3. **Update `CHANGELOG.md`.** Move the entries from `Unreleased` into a new `## [X.Y.Z] - YYYY-MM-DD` section and add the compare link at the bottom. The release workflow publishes this section as the release notes and fails if it is missing.
4. **Raise `engines.orca`** only if you used a field, event or capability newer than the current minimum. `orca plugin validate .` tells you.
5. **Rebuild `dist/`.** Run `npm run build` and commit the result. Orca runs the committed bundle, so a stale `dist/` ships old code.
6. **Verify.** Run `npm run verify`.
7. **Commit and push to `main`.**

   ```sh
   git commit -am "chore(release): vX.Y.Z"
   git push origin main
   ```
8. **Tag the commit and push the tag.** The directory pins the release to this exact commit.

   ```sh
   git tag -a vX.Y.Z -m vX.Y.Z
   git push origin vX.Y.Z
   ```
9. **Watch the Release workflow.** It checks that the tag matches the manifest and package versions, that every image the manifest names exists, that lint, typecheck and the build pass, that `dist/` matches `src/`, and then creates the GitHub release with the changelog section as its notes.
10. **Check the listing**, usually within an hour: `https://orca.dev/plugins/favasconcelos/ftools-orca-pod`. The page says exactly what to fix if the plugin is not listed.

## First release only

Add the topic once, so the directory discovers the repository:

```sh
gh repo edit favasconcelos/ftools-orca-pod --add-topic orca-plugin
```

## What the directory rejects

| Cause                                                                   | Check                                                     |
| ----------------------------------------------------------------------- | --------------------------------------------------------- |
| Invalid manifest                                                        | `orca plugin validate .`                                  |
| No detectable license                                                   | `LICENSE` is present and `license` is set in the manifest |
| Binary files (executables, archives, symlinks, TTF/OTF fonts)           | PNG images are fine; nothing else binary ships            |
| Publisher differs from the repo owner                                   | Leave `publisher` out of the manifest                     |
| Fork, archived repo or no version tag                                   | Push a `vX.Y.Z` tag                                       |
| Plugin id or owner uses a reserved name (`orca…`, `official`, `github`) | Id is `pod`, owner is `favasconcelos`                     |

## Fixing a bad release

Do not move or delete a published tag: the directory pins the commit and file hash. Fix forward with a new patch version. If a release is harmful, use **Report this plugin** on its directory page, or remove the repository's `orca-plugin` topic to stop new versions from being listed.

## Workflows

- `.github/workflows/ci.yml` runs on every push to `main` and every pull request: lint, typecheck, build and the `dist/` drift check.
- `.github/workflows/release.yml` runs on `vX.Y.Z` tags: the same checks, version and image checks, then the GitHub release.
- `.github/dependabot.yml` opens weekly pull requests for GitHub Actions and npm devDependencies. Minor and patch updates are grouped; majors stay separate.

All actions are pinned to a full commit SHA; keep the version in the trailing comment.
