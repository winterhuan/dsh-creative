# Model Options

Model Options extends DSH's model provider cards in Settings with batch controls for thinking capability and image input declarations plus provider retry configuration, staging changes as a revision-checked draft until saved.

## Sub-features

- `mo-open` opens `设置 → 模型` and reveals the `模型能力与重试` control on supported provider cards (`DeepSeek API` / `llm-pi-ai` providers).
- `mo-expand` expands the provider options panel to show batch capability actions and retry count input.
- `mo-stage-and-save` edits retry count (or resets to inherited) and saves with revision protection, keeping credentials and unrelated fields intact.
- `mo-reopen-check` closes and reopens `设置 → 模型` to prove persisted values reload from DSH settings rather than local React state.

## How to get to it (user POV)

- Click `账号菜单` in the sidebar footer, choose `设置`, then select `模型` in the Settings sidebar, and click `模型能力与重试` on a supported provider card.
- Press `⌥⌘,` (macOS) to open `设置`, then select `模型` and click `模型能力与重试`.

## Driving it with ego-browser

Preconditions:

- An isolated DSH instance is running with `--plugins model-options` (or a superset) and `dsh-verify.mjs doctor --run-id "$RUN_ID"` exits `0`.
- The first-run `预览版说明` dialog has been dismissed.

- **Open Model settings.** Click `loc=css:button[aria-label="账号菜单"]`, click the `设置` menuitem ref from the snapshot, then click `loc=role:button[name="模型"]`. The `模型` heading and at least one provider card (`DeepSeek API`) appear.
- **Open provider options.** Capture `await page.snapshot()`, locate the `模型能力与重试` button on the provider card, and click its ref. The options editor appears with capability controls and the retry field.
- **Edit and verify draft/save.** Enter a valid non-negative integer in the retry field (or toggle batch image input), click the save button shown in the snapshot, and verify no validation error (`aria-invalid="true"`) or save-error banner appears.
- **Confirm persistence.** Click `loc=role:button[name="关闭"]` to close Settings, reopen `账号菜单 → 设置 → 模型 → 模型能力与重试`, and verify the saved retry/capability value matches what was committed.
- **Restore baseline.** Reset the retry field via the inherited-retry action button and save again, or leave cleanup to dispose of the isolated `DSH_HOME`.
- **Capture proof.** Save the post-reopen ARIA snapshot to `output/verify/<runId>/model-options/settings.aria.txt` and screenshot via `await page.screenshot({ path: "<evidenceDir>/model-options/settings.png" })`.

## Gotchas

- `llm-deepseek` (the default `DeepSeek API` card) uses `inputModalities` for image input and does not expose pi-ai thinking-effort batch controls; verifying thinking-effort batch controls requires adding or configuring an `llm-pi-ai` provider in the isolated profile.
- Changing capability declarations only updates DSH adapter metadata; it does not probe live upstream endpoints and requires no real API call.
- Saving while settings are read-only or after an external revision bump is intentionally rejected while preserving the draft; if a save fails, check whether another editor touched the profile config concurrently.
