# AGENTS.md

Rules for the whole repo. Each extension has its own `AGENTS.md` with its architecture, workflow and testing notes: read `extensions/<name>/AGENTS.md` before changing that extension.

## Layout

- `extensions/<name>/` holds one extension: `manifest.json`, `package.json`, `README.md`, `AGENTS.md`, a `CLAUDE.md` containing `@AGENTS.md`, its source and `tests/`.
- The root holds only what applies to every extension. The root `package.json` makes each extension an npm workspace.

## Extensions are independent

- **Each extension chooses its own tooling.** Plain scripts with no build step are the default. An extension that needs a bundler, TypeScript or dependencies declares them in its own `package.json`, never in the root one, and builds to its own `dist/` (ignored by Git).
- **Browsers can't load files from outside the extension's folder.** An extension without a build step can't use code from a sibling or a shared folder, so copy small helpers. Add a shared package only when several extensions need the same code and they all have a build step.
- **Browser support is per extension.** Chrome and Firefox manifests differ (for example, Chrome's Manifest V3 uses `background.service_worker`, Firefox uses `background.scripts`). An extension that targets both documents how it produces each manifest. Don't assume an extension works in a browser its README doesn't list.

## Adding an extension

1. Create `extensions/<name>/` with the files listed under Layout. The `name` in `package.json` must match the folder.
2. Give it a `test` script if it has tests; `npm test` at the root picks it up.
3. Add it to the table in the root `README.md`.

## Commits

Commit straight to `main`; don't create feature branches. Commits use `type(extension/area): Sentence in the imperative`, for example `feat(stream-grabber/download-page): …` or `fix(stream-grabber): …`. Use `type(repo): …` for changes to the root. Then add a one-line summary and a few `- ` bullets that say what changed, tests included. Keep changes to different extensions in separate commits.

## Versioning

Each extension has its own version, which lives only in its `manifest.json` (`"version"`). `package.json` has none; don't add one. Follow semver, `MAJOR.MINOR.PATCH`:

| Bump | When | Example |
|---|---|---|
| `PATCH` | Bug fixes and small changes users won't see as new (`fix(…)`, `perf(…)`) | `1.3.0` → `1.3.1` |
| `MINOR` | New features or new visible behaviour that keep existing behaviour working (`feat(…)`) | `1.3.1` → `1.4.0`, resetting `PATCH` |
| `MAJOR` | Changes that break what users rely on: a removed feature, a new permission Chrome will prompt for, a changed file name or format | `1.4.0` → `2.0.0`, resetting the rest |

- Bump only the extensions that changed, once per release, not once per commit. If several changes go out together, the largest one decides the bump.
- Changes that don't ship to users (`docs(…)`, `test(…)`, `chore(…)`) don't bump the version.
- Chrome only accepts one to four dot-separated integers, so don't use pre-release or build suffixes like `-beta.1` or `+abc`.
- Put the bump in the commit with the change that triggers it, or in a separate `chore(<extension>/release): Bump version to X.Y.Z` commit.
