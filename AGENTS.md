# AGENTS.md

`dsh-creative` 管理 DeepSeek Harness（DSH）的插件子模块。按需查阅[工作区与开发参考](docs/developer/workspace.zh.md#source-map)进入目标仓库。

## 工作目录

- 父仓库主线为 `develop`；插件子模块沿用各自所属仓库的主线。
- 插件源码只在 `plugins/<仓库名>` 维护。父仓库不保留 `packages/winterhuan/` 副本，也不使用 `~/dsh-plugins`。
- 先在子模块提交并推送，再在父仓库提交对应指针；父仓库提交不会保存子模块内未提交的改动。保留其他未提交工作，按路径暂存。
- 交付 Phone APK 时，先在 `phone/` 子模块提交并合并到 `main`，从合并后的提交构建并打版本标签。沿用上一版签名，通过 GitHub Release 发布 APK 和 SHA-256 校验文件，向用户提供 Release 下载链接。
- 技能查看器统一在 `plugins/dsh-skills-viewer` 维护两个源码包，由构建生成可单次安装的 `plugin/`，不要手改产物。
- 本机市场索引在 Git 忽略的 `.worktrees/market-site` 检出维护（同一远程的 `gh-pages` 分支），发布记录以各仓库 GitHub Releases 与 `index.json` 为准。

## 必须遵守

- 依赖安装、构建和服务运行使用当前环境的原生工具链：Windows 使用 PowerShell 与 Windows Node.js；macOS 使用本机 Shell 与 Node.js；Linux／WSL 使用所在系统的 Shell 与 Linux Node.js。Windows 原生服务在 Windows 中操作，WSL 服务在 WSL 中操作；各环境分别安装依赖，不共用 `node_modules`。安装前先保留未提交工作并同步最新代码。
- 浏览器操作与真实 DSH 客户端验收使用 `ego-browser`；先运行 `ego-browser skill` 读取当前指南，实际验证后再报告结果。
- Story 工作台与创作行为跟随 `zenstory-ai/oh-story-dsh`；fork 仅保留官方 Ego 技能接入和预构建固定 Git 包发布所需的适配，范围见[创作集成](docs/subsystems/writer.zh.md)。
- 不修改根目录或子模块内 `upstream/` 的源码；它们只作参考与客户端测试来源。
- DSH 依赖按插件精确固定：Study、Shadow Mind、Project Default Mode、Model Options、Media Desk、Skill Viewer 与 Superagent 使用 `0.4.0-rc.2`／`dsh-v0.4.0-rc.2`，Oh Story 扩展兼容 `>=0.3.0-rc.1 <0.3.1-0 || >=0.4.0-rc.2 <0.4.1-0`，清单见[依赖策略](docs/developer/workspace.zh.md#dependency-policy)。升级时同步核对包、锁文件、补丁、标签与 Node 要求。
- 新用到 `ctx.remote.<命名空间>` 时，将提供它的 DSH 包加入对应包的 `devDependencies`，并写 `import type {} from '<包>/remote'`。
- 修改首行标记 `Copied from deepseek-harness` 的脚本或类型副本后，更新[上游拷贝改动表](docs/developer/workspace.zh.md#upstream-copies)。
- 客户端行为需在真实 DSH 验证。日常 profile 使用远程发布包；本地调试使用独立 profile，构建后重启开发进程并硬刷新。勿用裸 npm 包名的 `plugin-update` 覆盖 Git 安装。
- Windows 日常只运行 `web`、`student`，macOS 日常运行 `web`、`student`、`superagent`：Story、Media Desk 与通用工具集中在 `web`（Antfarm 已废弃不再维护），Student 保留学习模式，macOS 的 Superagent 随登录自启。Linux／WSL 同样使用 Web，不再单独运行 Story、Media、Writer 或 Antfarm。各平台复用 `dsh-sre` 和所属 profile 命令，安装、更新和启停按[服务约定](ops/dsh-sre/README.zh.md#independent-service-profiles)操作。
- 代码风格沿用 `upstream/AGENTS.md` 的 Conventions 与 Type safety；上游 monorepo 的发布流程不适用于这些独立插件。
- Superagent 研究原型保留自身依赖与源码检查；父仓库仍运行它的安装、类型检查、构建、测试和 README 检查，范围见[开发参考](docs/developer/workspace.zh.md#commands)。

## 命令

```sh
git submodule update --init --recursive
pnpm install
pnpm run plugins:install
pnpm run typecheck
pnpm run build
pnpm test
pnpm run doc-sync
pnpm run hygiene
```

根命令按子模块调用独立工具链。按改动范围选择能覆盖风险的最小充分检查；仅修改一个插件时，优先在该子模块执行对应检查。具体选择见[开发验证策略](docs/developer/workspace.zh.md#commands)。报告实际执行与未执行的检查；客户端行为仍须按上文要求进行真实 DSH 验收。

## Agent skills

### Issue tracker

父仓库任务使用 GitHub Issues；读写任务前查看 [issue tracker 约定](docs/agents/issue-tracker.md)。

### Triage labels

分类任务时采用五个标准标签，映射见 [triage labels](docs/agents/triage-labels.md)。

### Domain docs

父仓库采用 single-context，决策沿用 Agent Notes；探索领域或记录决策前查看 [domain docs](docs/agents/domain.md)。

### Shared skills

通用技能源码固定在 `tools/shared-agent-skills` 子模块；运行 `pnpm run skills:sync` 将清单中的共享技能同步到 `.agents/skills/`，`pnpm run skills:check` 验证同步副本。同步文件由共享仓库维护，不在本项目直接编辑；DSH 专用技能继续留在本项目。升级子模块指针后重新同步，并一起提交指针、锁文件和生成副本。

### Project goals

产品、架构或跨插件工作先读相关[项目目标](docs/project-goals.zh.md)。需要取舍时用 `/design-principles`，关键未知可能改变重要决定时用 `/empirical-research`；用 `/project-goals` 维护目标。候选目标、优先级和阈值未经人确认前保持未确认；明确且低风险的修改不必做完整研究。
