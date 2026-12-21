# Skill Viewer

Skill Viewer lets a user browse the skills available to the active DSH session, search by metadata, inspect full skill instructions in rendered preview or raw text mode, and read local reference files safely without invoking the skill or adding model context.

## Sub-features

- `sv-open` opens the `技能` dialog from the sidebar footer and lists available skills with a live count.
- `sv-search` filters the skill list by name or description and narrows to the DSH built-in `dsh-doc` skill (`1 / N 个技能`).
- `sv-read-body` displays the selected skill's full instructions and toggles between `预览` and `原文` tabs.
- `sv-read-ref` opens a local reference file (`references/dsh-version.md`) from the reference selector, shows `返回技能说明`, and returns to instructions.

## How to get to it (user POV)

- Click the `技能` button in the left sidebar footer (`aria-label="技能"`).

## Driving it with ego-browser

Preconditions:

- An isolated DSH instance is running with `--plugins skill-viewer` (or a superset) and `dsh-verify.mjs doctor --run-id "$RUN_ID"` exits `0`.
- The default `标准模式` preset includes DSH's built-in `dsh-doc` skill and its local `references/` files.
- The first-run `预览版说明` dialog has been dismissed.

- **Open dialog.** Click the sidebar footer button. Run `await page.click('loc=css:button[aria-label="技能"]')` and wait for `loc=css:input[placeholder="搜索技能…"]`. A `dialog "技能"` opens showing a skill count status (`N / N 个技能`) and a `刷新` button.
- **Search skill.** Filter for the built-in DSH documentation skill. Run `await page.fill('loc=css:input[placeholder="搜索技能…"]', "dsh-doc")` and inspect `await page.snapshot()`. The list narrows to `dsh-doc` (`1 / N 个技能`) with source `custom · filesystem`.
- **Inspect body and toggle raw view.** Click the `dsh-doc` button ref from the snapshot, verify heading `dsh-doc` renders in `region "技能详情"`, click `loc=role:tab[name="原文"]` and confirm `tabpanel "原文"` appears, then switch back with `loc=role:tab[name="预览"]`.
- **Open local reference.** Select `references/dsh-version.md` in the dialog's `<select>` (`参考文件`) control and wait for the reference view to render. Confirm `loc=role:button[name="返回技能说明"]` appears in `dialog "技能"`, then click `loc=role:button[name="返回技能说明"]` to return to instructions.
- **Capture proof.** Save ARIA snapshots (`preview.aria.txt`, `raw.aria.txt`, `reference.aria.txt`), `summary.json`, and (when the browser window is visible) a PNG screenshot under `output/verify/<runId>/skill-viewer/`.
- **Close cleanly.** Click `loc=css:button[aria-label="关闭"]` and verify `dialog "技能"` disappears from `await page.snapshot()`.

## Gotchas

- Blank sessions before a first user turn resolve skills from the preset's resident scope (which includes DSH's built-in `dsh-doc` and user-global skills), not from an arbitrary unactivated workspace directory.
- User-global skills from `~/.agents/skills` also appear in the catalog; never assert a hardcoded total count — filter for `dsh-doc` and assert `1 / N 个技能`.
- `page.snapshot()` captures the visible viewport; inside `region "技能详情"` the reference file heading may sit below the fold, while the presence of `loc=role:button[name="返回技能说明"]` confirms the reference view is active.
- On macOS, `page.screenshot()` times out if the `ego-browser` window is minimized or occluded; bring the window on-screen if PNG capture is required.
