# Project Default Mode

Project Default Mode lets a user bind a registered DSH workspace to its own default Agent preset so every new blank session opened under that workspace composes that preset instead of the global default.

## Sub-features

- `pdm-open-dialog` opens the `「<project>」的默认模式` overlay dialog from the session menu item `设为本项目默认模式`.
- `pdm-save-rule` selects a preset (or `跟随全局默认`) via the radio group and saves the workspace rule through DSH settings.
- `pdm-new-session` creates a new blank session under the same workspace and verifies it inherits the saved project default preset.
- `pdm-reset-global` resets the workspace rule back to following the global default and confirms persistence after reopening the dialog.

## How to get to it (user POV)

- Open the session context/actions menu on a session belonging to a registered workspace and choose `设为本项目默认模式` (`Set project default mode` in English).

## Driving it with ego-browser

Preconditions:

- An isolated DSH instance is running with `--plugins project-default-mode,study` (adding `study` or using built-in `聊天模式` provides a second preset distinct from `标准模式`) and `dsh-verify.mjs doctor --run-id "$RUN_ID"` exits `0`.
- The first-run `预览版说明` dialog has been dismissed.
- A registered workspace exists and has at least one session in the `会话` tree (`默认工作区` or an added `<runDir>/documents/verify-project`).

- **Open session menu.** Hover or open the context menu on the workspace session item (`loc=role:treeitem[name="新会话"]` or the active session header menu), take `await page.snapshot()`, and click the `设为本项目默认模式` menuitem ref.
- **Select and save a preset.** In the overlay dialog (`「…」的默认模式`), select a preset radio option other than the global default (for example `聊天模式` or `智能学习`), click the save button ref, and verify the dialog closes without `无法保存项目默认模式。`.
- **Confirm via new session.** Click the new-session button (`新建会话`), confirm the active workspace matches the configured project, and verify the Agent preset selector displays the saved project default preset rather than `标准模式`.
- **Confirm persistence and reset.** Reopen `设为本项目默认模式`, verify the saved preset is pre-selected, switch back to `跟随全局默认`, save, and reopen once more to confirm it cleared.
- **Capture proof.** Save ARIA snapshots and screenshots of the dialog selection and the inherited new-session preset under `output/verify/<runId>/project-default-mode/`.

## Gotchas

- Directories that are not registered as a DSH Workspace cannot store a rule; verify the session is attached to a registered workspace before concluding the menu entry is broken.
- Explicitly picking another preset when creating a session overrides the project default for that single session; test inheritance using a plain new blank session without manual preset selection.
- Sessions that already have at least one user turn, forked sessions, and subagent sessions are intentionally left untouched by project default rules.
