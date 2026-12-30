# WPS Lingxi smoke test
English | [中文](README.zh.md)

## Desktop experiment

Open an empty New Task without attachments in the installed Windows app, then run `powershell -NoProfile -File .\desktop-probe.ps1` from this directory. Keep the interactive desktop free while it runs. The script focuses the app, enters a fixed counting request with a random marker, verifies the input before submitting once, and checks the visible response for matching increments. A failed input check may leave an unsent draft. The test can consume quota and create a conversation. It does not access login files or copy a session. Visible UI updates do not establish a supported external streaming API or independent provider authorization.

### Background counting test

Leave Lingxi open, not minimized, with default permissions and no draft, attachments or running task. Keep another application in front. Run from this directory:

```powershell
powershell -NoProfile -File .\desktop-probe.ps1 -NewTask -Background
```

This checks a fixed mixed Chinese/English prompt. It posts text to the installed app window, verifies the exact editor contents, then invokes Send through UI Automation. There is no foreground fallback or clipboard access. Do not switch Lingxi tasks mid-test. A failed check can leave a partial draft; inspect it before retrying. A timeout after sending does not cancel the task. This requires an interactive Windows desktop and is not a headless API.

### Two-task routing experiment

Experimental, not yet validated end to end. Start with Lingxi already open behind another window, not minimized. Restoring a minimized window can leave the editor unable to receive text. Invoking the editor container can bring the app to the foreground, so this probe stops on a missing prefix instead.

From a disposable directory containing `lingxi-check-A/marker.txt` and `lingxi-check-B/marker.txt` (different random 32-character lowercase hex strings), run `desktop-probe.ps1 -SessionPair` in PowerShell. This uses the background checks above. It sends both folder paths, one per task, and requests a read of the corresponding marker. Do not use private data. The test declines additional permission requests from the test tasks. It then reopens A and B by temporary UI row identifiers, checks the exact initial user message before sending, and asks for each original task code without repeating it.

File reads and task recall are scored separately. Even a pass only demonstrates prompt-directed file reads and serial task switching within the same app instance. It does not prove a native working directory, filesystem isolation, parallel execution or restart-safe task IDs.

## Workspace file experiment

From the workspace root, use a disposable plain file named `lingxi-check-` plus 12 random lowercase hex digits and `.txt`. Its only line must be `input:` plus 32 random lowercase hex digits. On an empty Lingxi task without attachments, run `powershell -NoProfile -File .\plugins\paseo-provider-lingxi\desktop-probe.ps1 -Fixture <filename>`. The optional `-NewTask` switch opens a new task first. No project is selected automatically.

The prompt contains the absolute path but not the challenge value. Review file access in Lingxi yourself. The probe does not grant permissions; the prompt is not a sandbox. Success requires the exact transformed line on disk within 90 seconds. A timeout does not cancel the task. Resolve pending requests and inspect the file before manually removing it. This test does not verify relative paths or project isolation.

## Independent process

This is a standalone Windows probe for Lingxi Desktop 2.0.3 (app server 7.12.0), not a registered Paseo provider. Use Node 22 or newer from this directory. No package installation is needed.

```powershell
node --test probe.test.mjs
node probe.mjs
```

The first command uses synthetic frames only. The second launches a separate app server with an empty temporary profile and workspace. It requests a new session and, if accepted, sends one fixed counting prompt. A successful request can consume quota and leave a cloud conversation. The probe does not read desktop login state or list existing conversations.

On this installation an unconfigured session fails at `session/start` with RPC `-32603` and service code `500000001`. The isolated server logged `not logged in`. These error codes alone do not establish the cause. The bundled executable rejects `login --help`.

If WPS provisions a supported independent app-server authorization file, set `LINGXI_AUTH_FILE` to its local path for the probe process. Only the server receives the path via its `--auth-file` option. This mode has not been verified with an authorized file. Do not export desktop sessions or put credentials in the project.

Exit code zero requires a new session, accepted run, two or more matching text deltas, the expected reply, and normal completion. This establishes inference access, not the account identity or membership tier. Treat the post-login event formats as provisional until a real run passes.
