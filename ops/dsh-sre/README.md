# dsh-sre local service commands

English | [中文](README.zh.md)

This directory maintains the same DSH service commands on Windows, macOS, Linux and WSL. Windows starts native Node.js processes without a visible console; Linux and WSL use existing systemd user services named `dsh@<profile>.service`; macOS uses the existing controllers under `~/.dsh/installations/`.

- `dsh-sre` installs to `~/.local/bin/` and lists, inspects, starts, stops, and restarts profiles. Windows uses `.cmd` launchers in this directory and `~/.dsh/bin/`; add `~/.local/bin/` to your user PATH if it is absent.
- Use Node.js `24.22.3` and check it with `node -v`. The macOS scripts load Node.js and DSH from `~/.nvm/versions/node/v24.22.3/bin`.
- On all platforms, use `dsh-web` (an alias for `dsh-webctl`) for the combined Web service. The installer backs up and removes the separate Story, Media, Writer and Antfarm commands and keeps historical data. Web, Student and Superagent use ports 3080, 3082 and 3088 respectively.
- Windows, Linux and WSL share `dsh-service` across `web:3080`, `student:3082`, and `superagent:3088`.
- Windows also exposes `dsh-blog` on port 4173 when this checkout has built blog output and its Vite dependency; `dsh-sre` includes it in `all` unless a daily group selects other services.

When migrating from the old ports, stop Student and Superagent with the old commands first to avoid a conflict on port 3082. On Linux and WSL, update the listening ports in the systemd user services as well.

Install from the repository root with Python 3 available. Windows requires native Node.js and a globally installed DSH CLI; macOS and Linux require `lsof`, and Linux also requires working systemd user services:

```sh
python3 ops/dsh-sre/install.py
dsh-sre list
dsh-sre status
dsh-sre status web
dsh-sre restart student
```

The installer backs up existing scripts and symlinks to `~/.dsh/backups/dsh-sre-install-*/`, replaces the commands, and adds entry points in `~/.local/bin/`. Installation does not create services, restart processes, or change profile configuration. On Windows it backs up and removes the temporary `dsh-windows.ps1` entry. Edit the sources here and rerun the installer to keep the repository and installed scripts identical.

`dsh-sre` supports `list`, `status`, `start`, `stop`, and `restart`; omitting the action shows all statuses. Starting, stopping, and restarting require one profile or `all`. Status reads login links from the running process's output log, so its output contains login tokens. On Windows and Linux, individual profile commands also support `url` and following `logs`; for example, `dsh-student url` and `dsh-student logs`. Windows additionally supports `dsh-sre url` for all managed services or `dsh-sre url student` for one.

The Windows and Linux controller checks readiness through an authenticated page and checks Superagent setup. A profile status returns 0 when ready, 1 when unavailable, 2 for component errors, and 3 for pending setup; `dsh-sre` reports any nonzero status as 1. `stop` creates a manual stop marker; `start` and `restart` clear it. Linux's companion unit must honor that marker with `ConditionPathExists=!%h/.dsh/services/%i.stopped`.

Windows `start` and `restart` wait up to 45 seconds for readiness. A slower cold start returns 1 and leaves the launched process running; check `dsh-sre status` and the profile logs before retrying.

Windows Web and Student use loopback HTTP by default. For LAN access, set `~/.dsh/services/windows-lan.json` to a JSON object such as `{"web":"192.168.1.9","student":"192.168.1.9"}`. Use a private IPv4 address assigned to this computer. Only the listed Web and Student profiles switch to HTTPS. In `~/.dsh/services/tls/<IP>/`, place the PEM certificate chain in `cert.pem` and its unencrypted PEM private key in `key.pem`. Restrict access to the key. The certificate must cover the IP and be trusted on Windows and each connecting device. Transfer only the public CA certificate to another device. Open only the required TCP ports in the firewall. Set the remote address in the inbound rule to `Any` to allow all source addresses, or specify which addresses to allow.

Use `dsh-sre restart student` or `dsh-sre restart web` to apply changes. Restart checks the new local address, key and certificate before stopping the old process. A failed check does not fall back to LAN HTTP. Status and stop identify the running process using its original arguments even after a configuration edit. If the IP changes, update the file, certificate and firewall scope before restarting. Remove a profile from the file and restart it to return to loopback. Reinstalling the controller leaves the LAN file and certificates in place.

An optional `dailyProfiles` array limits default status and every explicit `all` action to that group; for example, `["web", "student"]`. Windows reads `~/.dsh/services/windows-config.json` and also applies the group to default `url`; macOS and Linux read `~/.dsh/services/config.json`. Each name must identify a unique installed managed profile. Without this setting, commands retain their full service scope. `list` marks managed entries as daily or on-demand. Target an on-demand service by name, such as `dsh-sre start superagent`. Reinstalling the commands preserves the group. This setting does not change login startup: disable the other profiles in launchd or systemd separately.

Windows records the installed Node executable, DSH CLI and checkout in `~/.dsh/services/windows-config.json`. The installer discovers them by default; use `--node`, `--dsh-cli`, or `--repository` when their locations differ. Reinstall after changing the Node installation. Runtime records in `windows-<profile>.json` identify the executable, arguments and creation time before status or stop accepts a PID; records from the temporary controller are accepted only when the executable and arguments match. Starting an already managed process is idempotent, and an occupied port fails before logs are replaced. Windows stops the managed process tree and writes `windows-<profile>.log` and `windows-<profile>.error.log` under `~/.dsh/logs/`; stopped services never return a login token from old logs. Startup is manual; the installer creates no login task or Windows service.

<a id="independent-service-profiles"></a>
## Daily profile data locations

- **Daily groups**: Windows runs `web` (`3080`) and `student` (`3082`) daily (`~/.dsh/services/windows-config.json`); macOS runs `web` (`3080`), `student` (`3082`), and `superagent` (`3088`) via LaunchAgent (`~/.dsh/services/config.json`). Restart rotates tokens; hard-refresh the browser after updates.
- **Web (`3080`)**: sessions and workspace registry live under `~/.dsh/profiles/web/data/`, shared attachments under `~/.dsh/attachments/`, Media Desk metadata under `~/.dsh/media-desk/`, and published works under `~/wiki/notes/`.
- **Student (`3082`)**: sessions live under `~/.dsh/profiles/student/data/`, Study workspace records under `/Users/winter/workspace/qiqiStudy/.study/` on macOS, and LAN HTTPS TLS certificates for `textbooks.host: auto` (`_dsh-student._tcp`) under `~/.dsh/student-textbook-tls/`.
- **Superagent (`3088`)**: business database and ticket workspaces live under `~/.dsh/state/superagent/`.
- **Proxy and backups**: launchd does not inherit terminal proxy env vars; configure HTTP proxy URLs in `~/.dsh/.env` per [DSH proxy guide](../../upstream/docs/user/guide/network-proxy.md). Back up `package.json`, `pnpm-lock.yaml`, `cordis.yml`, and `cordis.patch.yml` to `~/.dsh/backups/` before updating a daily profile.
