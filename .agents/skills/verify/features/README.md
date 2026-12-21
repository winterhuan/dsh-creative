# dsh-creative verification map

This directory is the maintained source for verifying user-facing plugin behavior of `dsh-creative` on a real isolated DeepSeek Harness (DSH) Web instance. Read this index before driving the app, then follow the matching feature file as the recipe.

## Baseline preconditions

- Build each target plugin before launching (`pnpm --dir plugins/<repo> run build`) so its installed artifacts reflect the working tree.
- Launch an isolated DSH instance via `.claude/skills/verify/scripts/dsh-verify.mjs launch --plugins <csv> --run-id <id>`.
- Confirm `dsh-verify.mjs doctor --run-id <id>` exits `0` with `isolatedHome: true`, `ownsProcess: true`, `authGateActive: true`, `documentsDirConfigured: true`, and `missingPlugins: []`.
- Confirm `ego-browser` is available and run `ego-browser skill` in the current session before sending scripts.
- Dismiss the first-run `预览版说明` dialog (`loc=role:button[name="继续"]`) on the fresh isolated `DSH_HOME`.
- Never drive the user's daily profiles (`web:3080`, `student:3082`, `superagent:3088`) or `~/.dsh`.

## Driving conventions

- Start every recipe from the baseline state unless its `Preconditions` specify extra plugins or workspace setup.
- Prefer ARIA labels, roles, and placeholders observed in `await page.snapshot()` over CSS layout selectors or coordinates.
- Treat every command and selector literally, keeping quoted labels unchanged.
- Run browser actions through `ego-browser nodejs` using ES module `import` and absolute paths; call `await page.url()` (it returns a Promise).
- Finish every `ego-browser` task space with `await task.finish({ keep: [] })` in a closing round before calling `dsh-verify.mjs cleanup`.
- Never remove `output/verify/<runId>/` during cleanup, and never store login tokens or cookies inside evidence files.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes an ARIA snapshot (`.aria.txt`) and a PNG screenshot (`.png`) saved under `output/verify/<runId>/<feature>/`.
- State-mutating proof includes a read-only second check (re-opening the dialog/panel, reloading the page, or checking the isolated config/workspace file).
- Record the feature ID, entry point, plugin set, and `doctor` result with every evidence bundle.
- Report an unreachable path with the attempted command and exact unmet precondition; never weaken a journey or claim an unverified entry point passed through another path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with ego-browser` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command or script step and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

Keep internal implementation details out of the map. Name only user paths, stable handles, required state, commands, and observable proof.

## Features

- [Skill Viewer](./skill-viewer.md) covers opening the skills catalog, searching for `dsh-doc`, reading full instructions in preview/raw modes, and opening a local reference file (`references/dsh-version.md`).
- [Model Options](./model-options.md) covers opening model settings, expanding provider capability/retry controls, staging edits, and verifying persisted or discarded draft state.
- [Study Workbench](./study-workbench.md) covers switching to the Study preset, opening the Knowledge Base and Exams panels, and verifying the preset gate when not in a Study session.
- [Project Default Mode](./project-default-mode.md) covers opening the per-project default mode dialog from a registered workspace session, saving a preset rule, and verifying a new blank session inherits it.
