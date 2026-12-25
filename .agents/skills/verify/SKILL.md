---
name: verify
description: Launch an isolated DeepSeek Harness (DSH) Web instance with locally built dsh-creative plugins, check its health, drive real user journeys through ego-browser, capture proof artifacts, and tear down cleanly without touching daily profiles (web:3080, student:3082, superagent:3088). Use whenever proving UI, Remote, preset, or plugin-loading changes in dsh-creative on the real DSH runtime.
---

# Verify dsh-creative plugins on real DSH

`dsh-creative` maintains independent DeepSeek Harness (DSH) plugins under `plugins/` whose primary user surface is the DSH Web client (`dsh --profile <name> --host 127.0.0.1 --port 0 --no-open`) backed by a local DSH Host. Secondary surfaces — the Study Android app in `phone/`, the static blog in `sites/personal-blog/`, and CLI helpers — have separate workflows and are outside this browser driver. Never drive the user's daily profiles (`~/.dsh`, `web:3080`, `student:3082`, `superagent:3088`); every verification run creates its own disposable `DSH_HOME`, temporary `documentsDirectory`, and ephemeral port.

Read [the feature map](features/README.md) before driving a journey so you cover every mapped entry point and precondition.

## Launch

Build the plugin(s) you changed first if their artifacts are stale (`pnpm --dir plugins/<repo> run build`), then launch an isolated DSH Web instance with the shipped helper:

```sh
.claude/skills/verify/scripts/dsh-verify.mjs launch \
  --plugins skill-viewer,project-default-mode,model-options \
  --run-id "$RUN_ID"
```

`--plugins all` includes `skill-viewer`, `project-default-mode`, `model-options`, `study`, `shadow-mind`, `media-desk`, `oh-story` and `superagent`. Select a subset with a comma-separated list.

For Paseo tests, explicitly select `--plugins study,paseo --paseo-home "$PASEO_TEST_HOME"`. Start a standalone test daemon in a fresh system temporary directory with a separate loopback port, relay disabled and the required test provider. The helper checks this daemon at launch and in `doctor`. An isolated DSH profile alone still connects to the daily Paseo daemon by default. After DSH cleanup, stop only the test daemon and remove its temporary home.

What `launch` guarantees from an empty data dir:

- Creates an isolated `DSH_HOME` under `<tmpdir>/dsh-creative-verify-<runId>/dsh-home` and initializes a fresh `verify` profile from DSH's default `web` template.
- Links each requested plugin's built installation directory into that profile (`dsh plugin --profile verify add <abs-install-dir>`).
- Generates `override.patch.yml` to redirect `workspace-controller.config.documentsDirectory` to `<runDir>/documents` so the default workspace never touches `~/Documents`.
- Seeds a disposable synthetic project at `<runDir>/documents/verify-project` (including `.agents/skills/verify-demo/SKILL.md` and `references/sample.md`) for workspace-scoped checks.
- Starts `dsh --profile verify --patch <patchPath> --host 127.0.0.1 --port 0 --no-open` detached, waits for the readiness log line `dsh web: http://127.0.0.1:<port>/?token=...`, and probes `GET http://127.0.0.1:<port>/` until it answers with HTTP `401` (auth gate active) and `text/html`.
- Writes the single-run login URL with mode `0600` to `<runDir>/login-url.txt` and prints redacted metadata JSON (including `runDir`, `evidenceDir`, `pid`, `port`, and `baseUrl` without tokens).

Parallel runs are safe because each run gets its own `--run-id`, `DSH_HOME`, `documentsDirectory`, and OS-assigned ephemeral port (`--port 0`).

## Doctor

Run the read-only health check before driving the browser and whenever anything looks off:

```sh
.claude/skills/verify/scripts/dsh-verify.mjs doctor --run-id "$RUN_ID"
```

`doctor` exits `0` only when every check passes:

- `isolatedHome`: `dshHome` is not `~/.dsh`.
- `ownsProcess`: the recorded `pid` is alive and belongs to `dsh`/`node`.
- `httpReady` and `authGateActive`: unauthenticated `GET <baseUrl>` returns HTTP `401` with `text/html` (confirming both server liveness and the auth gate without consuming the login token).
- `configOk`: `dsh --profile verify --patch <patchPath> --dump-config` contains every requested plugin package name and the isolated `documentsDirectory`.
- `loginUrlPresent`: `<runDir>/login-url.txt` exists and is non-empty.
- `evidenceIsolated`: `evidenceDir` exists outside `runDir` so cleanup cannot delete proof artifacts.

## Drive

Drive the real browser UI with `ego-browser` (run `ego-browser skill` first after any session start or compaction). `ego-browser nodejs` executes as an ES module outside the shell working directory, so use `import` (not `require`) and absolute paths everywhere.

Open the isolated instance and dismiss the first-run preview dialog:

```sh
ego-browser nodejs <<EOF
import fs from "node:fs";
const state = JSON.parse(fs.readFileSync("${RUN_DIR}/state.json", "utf8"));
const loginUrl = fs.readFileSync(state.loginUrlFile, "utf8").trim();
const task = await createTaskSpace("verify-${RUN_ID}");
const page = task.page("p1");
await page.goto(loginUrl);
const hasNotice = await page.waitForSelector('loc=role:button[name="继续"]', { timeout: 10000 }).then(() => true, () => false);
if (hasNotice) {
  await page.click('loc=role:button[name="继续"]');
}
await page.waitForSelector('loc=css:button[aria-label="插件"]', { timeout: 15000 });
console.log("URL:", await page.url());
console.log(await page.snapshot());
EOF
```

Stable UI handles verified on DSH `0.3.0-rc.2` (Chinese UI default; check snapshot for English equivalents if locale differs):

- Sidebar global panels: `loc=css:button[aria-label="插件"]`, `loc=css:button[aria-label="知识库"]`, `loc=css:button[aria-label="考试与测验"]`.
- Sidebar footer: `loc=css:button[aria-label="技能"]` (Skill Viewer), `loc=css:button[aria-label="账号菜单"]` (opens Settings menu item `设置`).
- Settings dialog: `loc=role:button[name="通用设置"]`, `loc=role:button[name="模型"]`, `loc=role:button[name="Agent 预设"]`, `loc=role:button[name="关闭"]`.
- Workspace & session controls: `loc=css:button[aria-label="添加工作区"]`, `loc=role:treeitem[name="默认工作区"]`, `loc=role:treeitem[name="新会话"]`, `loc=css:button[aria-label="选择工作区"]`.
- Always read a fresh `await page.snapshot()` before clicking unlabeled or dynamic items (such as the Agent preset hero button or provider sub-buttons), and remember `await page.url()` returns a Promise in `ego-browser`.
- On macOS, `page.screenshot()` can time out (`Page.captureScreenshot`) if the `ego-browser` window is minimized or occluded and has not painted a frame; ensure the browser window is visible when capturing PNGs, and always capture `page.snapshot()` ARIA trees regardless.

When finished observing in the browser, close the task space in a separate round:

```sh
ego-browser nodejs <<EOF
const task = await useTaskSpace("verify-${RUN_ID}");
await task.finish({ keep: [] });
EOF
```

## Evidence

Store proof artifacts under the run's `evidenceDir`, which defaults to `output/verify/<runId>/` (git-ignored via `/output/` in `.gitignore` and separate from `<runDir>`).

Proof standards:

- Exercise the real user path through the DSH Web UI; do not call internal React setters, mutate SQLite directly to fake a UI state, or bypass the Remote boundary.
- Capture both the user action and the resulting state: save ARIA snapshots (`.aria.txt`), screenshots (`.png`), and a concise `summary.json` naming the feature ID, entry point used, tested plugins, and `doctor` output.
- Verify side effects alongside visible UI when a journey persists state (for example, re-open the panel or reload the page, or inspect the isolated profile's `cordis.patch.yml` / workspace files).
- Never write login tokens, cookies, API keys, or raw `dsh.log` token lines into `evidenceDir` or repository files.
- If a feature depends on external provider credentials or a paired phone that is absent in the isolated run, report that path as blocked with the exact unmet precondition rather than mocking it away.

## Cleanup

Tear down the isolated DSH process and scratch directory after closing the `ego-browser` task space (also run this after any failed attempt so no ports or processes are stranded):

```sh
.claude/skills/verify/scripts/dsh-verify.mjs cleanup --run-id "$RUN_ID"
```

`cleanup` stops only the exact `pid` recorded in `<runDir>/state.json` (verified against `ps` before sending `SIGTERM`, falling back to `SIGKILL` after 5s — never `pkill`), deletes `<runDir>` (including `dsh-home`, `documents`, `dsh.log`, and `login-url.txt`), refuses to run if `evidenceDir` is inside `runDir`, and reports `evidenceExists` and `evidenceFileCount` so you can confirm proof survived teardown.

## Helpers

- `.claude/skills/verify/scripts/dsh-verify.mjs` (executable Node ESM CLI):
  - `launch [--plugins <csv|all>] [--run-id <id>] [--run-dir <dir>] [--evidence-dir <dir>] [--timeout <ms>]`
  - `doctor (--run-id <id> | --run-dir <dir>)`
  - `cleanup (--run-id <id> | --run-dir <dir>)`
