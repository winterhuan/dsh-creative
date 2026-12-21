# Study Workbench

Study Workbench adds the `智能学习` Agent preset, the `知识库` and `考试与测验` global panels, and the right-hand learning workbench (profile, growth diorama, and targeted practice) on top of native DSH sessions.

## Sub-features

- `study-gate` shows the explicit prompt `先打开一个智能学习会话。` when `知识库` is opened while the active session uses a non-Study preset.
- `study-preset` exposes `智能学习` in the new-session Agent preset selector and switches the active session to Study mode.
- `study-kb-tabs` opens `知识库` in a Study session with its sibling tabs (`课本书架`, `错题书架`, `课本管理`, `课外阅读`).
- `study-exams-panel` opens `考试与测验` from the sidebar global panel.

## How to get to it (user POV)

- Click `知识库` (`aria-label="知识库"`) or `考试与测验` (`aria-label="考试与测验"`) in the sidebar global panels.
- On a new session screen, click the Agent preset selector (`选择新任务使用的 Agent 预设`) and choose `智能学习`.
- Click `打开右侧边栏` (`aria-label="打开右侧边栏"`) while in a `智能学习` session to reach the learning workbench and growth diorama.

## Driving it with ego-browser

Preconditions:

- An isolated DSH instance is running with `--plugins study` (or a superset) and `dsh-verify.mjs doctor --run-id "$RUN_ID"` exits `0`.
- The first-run `预览版说明` dialog has been dismissed.

- **Verify non-Study gate.** While on the default `标准模式` session, click `loc=css:button[aria-label="知识库"]`. `container "知识库"` renders `先打开一个智能学习会话。`.
- **Switch to Study preset.** Return to the session via `loc=role:treeitem[name="新会话"]`, take a snapshot, click the `选择新任务使用的 Agent 预设` button ref (displaying `标准模式`), then click the `智能学习` menuitem ref. Confirm the preset selector updates to `智能学习`.
- **Open Study Knowledge Base.** Click `loc=css:button[aria-label="知识库"]` and take `await page.snapshot()`. Verify the non-Study gate text is gone and the Study knowledge base tabs render for the active workspace.
- **Open Exams panel.** Click `loc=css:button[aria-label="考试与测验"]` and verify the exams panel renders without uncaught errors.
- **Capture proof.** Save ARIA snapshots and screenshots for both the gated state and active Study state under `output/verify/<runId>/study-workbench/`.

## Gotchas

- `dsh-study` requires a built `plugins/dsh-study/lib/client.js`; run `pnpm --dir plugins/dsh-study run build` after any source change before launching.
- Interactive OpenMAIC lesson generation, Jev textbook review, and Phone pairing require external API credentials or a paired Android client; in an offline isolated run, report those sub-journeys as blocked with the exact missing credential or device precondition instead of faking responses.
- Never point a verification run at `~/.dsh` or the user's real `qiqiStudy` workspace; isolated runs always use `<runDir>/documents` so real learning records and SQLite databases stay untouched.
