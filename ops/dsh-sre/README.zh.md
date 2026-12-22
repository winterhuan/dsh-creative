# dsh-sre 本机管理命令

[English](README.md) | 中文

本目录为 Windows、macOS、Linux 和 WSL 维护相同的 DSH 服务管理命令。Windows 启动无可见控制台的原生 Node.js 进程；Linux／WSL 使用已有的 systemd 用户服务 `dsh@<profile>.service`；macOS 使用 `~/.dsh/installations/` 下已有的控制器。

- `dsh-sre` 安装在 `~/.local/bin/`，用于查看各 profile 状态并统一启停。Windows 在此目录和 `~/.dsh/bin/` 生成 `.cmd` 入口；用户 PATH 中缺少 `~/.local/bin/` 时需补上。
- 使用 Node.js `24.22.3`，可用 `node -v` 核对。macOS 从 `~/.nvm/versions/node/v24.22.3/bin` 加载 Node.js 和 DSH。
- 各平台使用 `dsh-web`（即 `dsh-webctl`）管理合并后的 Web 服务。安装器备份并移除 Story、Media、Writer、Antfarm 的独立命令，保留历史数据。各平台 Web、Student、Superagent 的端口分别为 3080、3082、3088。
- Windows、Linux 和 WSL 共用 `dsh-service`，统一对应 `web:3080`、`student:3082`、`superagent:3088`。
- Windows 在当前检出包含博客构建产物和 Vite 依赖时另提供端口 4173 的 `dsh-blog`；日常组未另行选择服务时，`dsh-sre` 将它纳入 `all`。

从旧端口升级时，先用旧命令停止 Student 和 Superagent，避免两个服务争用 3082。Linux／WSL 还需同步修改 systemd 用户服务的监听端口。

在仓库根目录安装，需 Python 3。Windows 需原生 Node.js 和全局安装的 DSH CLI；macOS 和 Linux 需 `lsof`，Linux 还需可用的 systemd 用户服务：

```sh
python3 ops/dsh-sre/install.py
dsh-sre list
dsh-sre status
dsh-sre status web
dsh-sre restart student
```

安装器先将原脚本与符号链接备份到 `~/.dsh/backups/dsh-sre-install-*/`，再替换命令并建立 `~/.local/bin/` 入口；安装不创建服务、不重启进程、不修改 profile 配置。Windows 同时备份并移除临时入口 `dsh-windows.ps1`。后续修改本目录源码后重新运行安装器，保持仓库与运行脚本一致。

`dsh-sre` 支持 `list`、`status`、`start`、`stop`、`restart`；省略动作时查看全部状态。启停与重启必须指定一个 profile 或 `all`。状态页从运行进程的输出日志读取登录链接，输出含登录令牌。Windows 和 Linux 单 profile 命令另支持 `url` 和持续跟踪的 `logs`；例如 `dsh-student url`、`dsh-student logs`。Windows 另支持 `dsh-sre url` 查看全部受管服务的入口，或 `dsh-sre url student` 查看一个。

Windows 和 Linux 控制器通过认证页面检查就绪状态，并检查 Superagent 业务配置。单 profile 状态返回 0 表示就绪，1 表示不可用，2 表示组件异常，3 表示业务配置待完成；`dsh-sre` 汇总任一非零状态为 1。`stop` 写入手动停止标记，`start`／`restart` 清除标记；Linux 的配套单元需通过 `ConditionPathExists=!%h/.dsh/services/%i.stopped` 尊重该标记。

Windows 的 `start` 和 `restart` 最多等待 45 秒就绪。较慢的冷启动会返回 1，并保留已启动的进程；重试前先查看 `dsh-sre status` 和对应 profile 的日志。

Windows 的 Web 和 Student 默认使用本机回环地址和 HTTP。需要局域网访问时，将 `~/.dsh/services/windows-lan.json` 设为 JSON 对象，例如 `{"web":"192.168.1.9","student":"192.168.1.9"}`。使用分配给本机的私有 IPv4 地址。只有列出的 Web 和 Student 会改用 HTTPS。在 `~/.dsh/services/tls/<IP>/` 下用 `cert.pem` 存放 PEM 证书链，用 `key.pem` 存放未加密的 PEM 私钥，并限制私钥访问权限。证书必须覆盖该 IP，且 Windows 和每台接入设备都须信任它。向其他设备只传输公开的 CA 证书。在防火墙中只开放所需的 TCP 端口。将入站规则的远程地址设为 `Any` 可允许所有来源地址连接，也可指定允许的地址。

执行 `dsh-sre restart student` 或 `dsh-sre restart web` 应用变更。重启时先检查新地址是否属于本机，并校验私钥和证书，再停止旧进程。校验失败不会退回局域网 HTTP。修改配置后，状态查询和停止操作仍按原启动参数识别运行中的进程。IP 变化时先更新配置、证书和防火墙范围，再重启。从配置中移除对应 profile 并重启即可恢复本机回环访问。重新安装控制器会保留局域网配置和证书。

可选的 `dailyProfiles` 数组将默认状态和所有显式 `all` 操作限制到日常组，例如 `["web", "student"]`。Windows 读取 `~/.dsh/services/windows-config.json`，默认 `url` 也使用该组；macOS 和 Linux 读取 `~/.dsh/services/config.json`。每个名称必须指向已安装的受管 profile，且不能重复。未设置时保留原有的全部服务范围。`list` 标明受管入口为日常或按需；按需服务可指定名称操作，例如 `dsh-sre start superagent`。重新安装命令会保留日常组。此配置不改变登录自启动，其他 profile 的 launchd 或 systemd 自启动需单独关闭。

Windows 在 `~/.dsh/services/windows-config.json` 记录已安装的 Node 可执行文件、DSH CLI 和仓库检出。安装器默认自动发现这些路径，位置不同时可传入 `--node`、`--dsh-cli` 或 `--repository`；更换 Node 安装后需重新安装命令。运行记录 `windows-<profile>.json` 在状态查询或停止前核对可执行文件、参数和进程创建时间；临时控制器的旧记录仅在可执行文件和参数匹配时接受。重复启动已有受管进程不会另启进程，端口被占用时在替换日志前失败。Windows 停止受管进程树，日志写入 `~/.dsh/logs/` 下的 `windows-<profile>.log` 和 `windows-<profile>.error.log`；已停止的服务不会从旧日志返回登录令牌。服务手动启动，安装器不创建登录任务或 Windows 服务。

<a id="independent-service-profiles"></a>
## 日常 profile 数据与证书位置

- **日常服务组**：Windows 日常运行 `web`（`3080`）与 `student`（`3082`）（`~/.dsh/services/windows-config.json`）；macOS 经 LaunchAgent 登录自启 `web`（`3080`）、`student`（`3082`）与 `superagent`（`3088`）（`~/.dsh/services/config.json`）。重启会轮换令牌，更新后硬刷新浏览器。
- **Web（`3080`）**：会话与工作区登记位于 `~/.dsh/profiles/web/data/`，公共附件位于 `~/.dsh/attachments/`，Media Desk 元数据位于 `~/.dsh/media-desk/`，作品目录位于 `~/wiki/notes/`。
- **Student（`3082`）**：会话位于 `~/.dsh/profiles/student/data/`，macOS 学习档案位于 `/Users/winter/workspace/qiqiStudy/.study/`，`textbooks.host: auto`（`_dsh-student._tcp`）局域网 HTTPS 证书位于 `~/.dsh/student-textbook-tls/`。
- **Superagent（`3088`）**：业务库与工单工作目录位于 `~/.dsh/state/superagent/`。
- **代理与升级备份**：launchd 不继承终端代理环境变量，按 [DSH 代理指南](../../upstream/docs/user/guide/network-proxy.md)在 `~/.dsh/.env` 中配置 HTTP 代理。更新日常 profile 前先将 `package.json`、`pnpm-lock.yaml`、`cordis.yml` 与 `cordis.patch.yml` 备份到 `~/.dsh/backups/`。
