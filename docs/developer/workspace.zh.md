---
description: "仓库布局、子模块源码归属、构建与隔离验证流程、依赖策略、上游拷贝记录及本机排障参考。"
---

# 工作区与开发参考

[English](workspace.md) | 中文

## 概述

本参考维护父仓库与插件子模块的源码归属、根目录构建命令、隔离 DSH 验证流程、DSH 依赖固定策略、上游拷贝改动表与常见本机排障。各插件的运行时契约由对应包 README 维护，日常服务运维见 [ops/dsh-sre](../../ops/dsh-sre/README.zh.md)，架构取舍见 [Agent Notes](../../.agents/notes/README.zh.md)。

## 目录

- [子模块与源码归属](#source-map)
- [开发命令与构建流程](#commands)
- [本地安装与隔离验证](#verification)
- [依赖策略与升级清单](#dependency-policy)
- [上游拷贝文件与本地改动](#upstream-copies)
- [本机排障速查](#troubleshooting)

-----

<a id="source-map"></a>
## 子模块与源码归属

插件源码仅在 `plugins/` 下的独立 GitHub 子模块仓库中维护。父仓库通过 `.gitmodules` 和子模块指针记录固定提交，不再保留 `packages/winterhuan/` 副本。

| 子模块 | 源码目录（相对子模块根目录） | 构建后的安装目录 |
|---|---|---|
| [oh-story-dsh](../../plugins/oh-story-dsh/README.md) | `packages/dsh-plugin`；固定技能在 `packages/knowledge` | `packages/dsh-plugin`（需先构建） |
| [dsh-study](../../plugins/dsh-study/README.zh.md) | `src`（OpenMAIC）和 `src/student`（教材与课程） | 子模块根目录 |
| [dsh-project-default-mode](../../plugins/dsh-project-default-mode/README.zh.md) | `packages/winterhuan/project-default-mode` | `packages/winterhuan/project-default-mode` |
| [dsh-client-ui-settings-model-options](../../plugins/dsh-client-ui-settings-model-options/README.zh.md) | `packages/winterhuan/ui-settings-model-options` | `packages/winterhuan/ui-settings-model-options` |
| [dsh-skills-viewer](../../plugins/dsh-skills-viewer/README.zh.md) | `packages/winterhuan/skill-viewer`、`packages/winterhuan/ui-skill-viewer` | `plugin`（包含两个包） |
| [dsh-media-desk](../../plugins/dsh-media-desk/README.zh.md) | `src`、`client` | 子模块根目录（含预构建 `dist/client.js`） |
| [dsh-shadow-mind](../../plugins/dsh-shadow-mind/README.zh.md) | `src`（单包：审查运行时、命令与预设入口） | 子模块根目录（预构建固定 Git 发布包） |
| [dsh-superagent-prototype](../../plugins/dsh-superagent-prototype/README.zh.md) | `src`、`prompts`、`docs` | 子模块根目录（研究原型，预构建固定 Git 发布包） |

```text
dsh-creative/
├── plugins/
├── phone/
├── sites/personal-blog/
├── ops/dsh-sre/
├── scripts/
├── tests/
├── docs/
├── .agents/
├── upstream/
├── .worktrees/market-site/
└── .gitmodules
```

`plugins/` 包含 8 个独立 DSH 插件子模块，`phone/` 为 Gradle Android 应用，`sites/personal-blog/` 为静态博客，`ops/dsh-sre/` 为跨平台服务控制器，`scripts/` 与 `tests/` 维护根调度与门禁检查，`docs/` 与 `.agents/` 维护跨插件文档、技能与 Agent Notes，`upstream/` 为只读 DSH 参考子模块，`.worktrees/market-site/` 为本机 Git 忽略的 `gh-pages` 检出。

每个插件子模块维护各自的 `package.json`、锁文件和构建配置；带嵌套 `upstream/` 的插件各自维护只读参考。改动先在子模块提交并推送，再在父仓库提交对应子模块指针。`.worktrees/market-site` 是本仓库 `gh-pages` 分支的本地检出，用于维护[插件市场](https://winterhuan.github.io/dsh-creative/index.json)的 `index.json` 和 `plugins.txt`。

[个人博客](../../sites/personal-blog/README.zh.md)使用独立依赖与锁文件（`pnpm run blog:dev`、`blog:build`、`blog:check`）。[Student Android 应用](../../phone/README.zh.md)在 `phone/` 下使用 Gradle 构建，课本资料 `phone/textbooks/`、验收材料 `phone/evidence/` 和 `phone/local.properties` 仅保留在本地并由 Git 忽略。

<a id="commands"></a>
## 开发命令与构建流程

使用 Node `24.22.3`（满足 Study 与 DSH `0.4.0-rc.2` 的 `^24.22.3 || >=26.13.1` 要求）和 `pnpm 11.7.0`。新检出后在父仓库根目录初始化：

```sh
git submodule update --init --recursive
pnpm install
pnpm run plugins:install
```

根目录批量检查命令如下；仅修改单个插件时，在该子模块根目录运行对应命令即可：

```sh
pnpm run typecheck
pnpm run build
pnpm test
pnpm run doc-sync
pnpm run hygiene
```

`plugins:install` 在每个插件子模块中运行 `pnpm install --frozen-lockfile`。`doc-sync` 运行 16 项文档与结构检查，`hygiene` 检查客户端文案国际化、`unknown` 断言与导出 JSDoc。Oh Story 沿用自身 `pnpm verify` 流程与上游文档规则（见[创作子系统](../subsystems/writer.zh.md)）。Superagent 保留自身依赖与源码检查，父仓库仍运行其安装、类型检查、构建、测试和双语 README 检查。跨平台 Linux 验收按 [Linux 验收教程](linux-acceptance.zh.md)执行。

按改动范围选择验证，不要每次提交都运行全部根门禁。先运行直接覆盖行为的聚焦测试或检查；仅修改一个插件时，优先在该子模块运行对应命令。改动跨插件或影响根级工具与契约时，再选择根检查：仓库脚本和共享类型关系用 `typecheck`；构建配置、包导出或客户端代码用 `build`；行为或共享测试契约变化用 `test`；文档、Agent Notes 或 skill 元数据变化用 `doc-sync`；客户端 UI 文案、类型断言或导出 JSDoc 变化用 `hygiene`。客户端行为仍须进行隔离的真实 DSH 验收。跨插件的大范围改动或依赖升级应运行下文所述的更完整适用流程，并报告已运行、未运行的检查及剩余风险。

<a id="verification"></a>
## 本地安装与隔离验证

日常 profile（`web:3080`、`student:3082`、`superagent:3088`）使用远程固定 Git 发布包，统一由 `dsh-sre` 管理（见 [ops/dsh-sre](../../ops/dsh-sre/README.zh.md#independent-service-profiles)）。切勿使用裸 npm 包名的 `plugin-update` 覆盖 Git 安装。

发布前须在隔离 profile 或通过仓库的 [verify 技能](../../.agents/skills/verify/SKILL.md)验证本地改动。构建目标插件后创建或复用临时 profile、安装本地构建目录、在随机端口启动并硬刷新浏览器：

```sh
cd plugins/oh-story-dsh
pnpm run build
dsh --profile creative-dev --from-default-profile web --dump-config > /dev/null
dsh plugin --profile creative-dev add "$PWD/packages/dsh-plugin"
dsh --profile creative-dev --host 127.0.0.1 --port 0 --no-open
```

需要完全隔离时，为命令指定独立 `DSH_HOME`，首次打开浏览器前将 `workspace-controller.config.documentsDirectory` 指向临时目录，并用 `ego-browser` 完成真实客户端验证（先执行 `ego-browser skill`）。技能查看器构建输出到 `plugins/dsh-skills-viewer/plugin/`，Host 与 Client 单次安装。

<a id="dependency-policy"></a>
## 依赖策略与升级清单

DSH 依赖按插件逐包精确固定，不使用 `*` 或 `latest`。

- Study、Shadow Mind、Project Default Mode、Model Options、Skill Viewer、Media Desk 与 Superagent 固定使用 DSH `0.4.0-rc.2`、上游标签 `dsh-v0.4.0-rc.2`、`@deepseek-ai/cordis ~4.3.0`、`cordis-plugin-{group,include,loader} ~1.3.0` 和 `@deepseek-ai/schemastery ~3.21.0`。
- Oh Story 保留上游固定依赖，并声明兼容 `>=0.3.0-rc.1 <0.3.1-0 || >=0.4.0-rc.2 <0.4.1-0`。
- 父仓库 `pnpm-workspace.yaml` 将 `micromark-util-types` 固定为 `2.0.3`，使 Markdown 与 GFM 扩展共用同一 `TokenTypeMap`。
- 新用到 `ctx.remote.<命名空间>` 时，将提供它的 DSH 包加入对应包的 `devDependencies`，并添加 `import type {} from '<包>/remote'`。

升级 DSH 版本时逐个插件迁移：更新依赖、锁文件、Typert 补丁与嵌套 `upstream/` 标签；完成类型检查、构建、测试及隔离真实 DSH 浏览器验收；同步父仓库工具依赖、根 `upstream/` 指针与下方的上游拷贝表；再发布不可移动标签并更新 `.worktrees/market-site/index.json`，最后更新日常 profile。

<a id="upstream-copies"></a>
## 上游拷贝文件与本地改动

各插件子模块中从 `dsh-v0.4.0-rc.2` 拷贝的构建脚本、测试环境与客户端类型副本如下（路径以 Study 为例）。修改首行带 `Copied from deepseek-harness` 的文件后同步更新本表。

| 子模块内文件 | 上游来源 | 本地改动 |
|---|---|---|
| `scripts/tsdown.client.ts` | `packages/client/tsdown.client.ts` | 内联 `optionalStringArray` 与 `stripClientSuffix`；platform、构建环境与策略改为相对导入；`REPOSITORY_ROOT` 使用 `new URL('..', import.meta.url)` |
| `scripts/modules/src/assets.ts` | `packages/client/modules/src/assets.ts` | 无（上游模块源码） |
| `scripts/modules/src/chunks.ts` | `packages/client/modules/src/chunks.ts` | 无（上游模块源码） |
| `scripts/client-build-environment.ts` | `scripts/client-build-environment.ts` | 从 `CLIENT_ARTIFACT_PATTERNS` 移除 `apps/web/dist/**/*` |
| `scripts/bundle-input-isolation.ts` | `scripts/bundle-input-isolation.ts` | 仅版本标注 |
| `scripts/experimental-package-policy.ts` | `scripts/experimental-package-policy.ts` | 同步 rc.2 实验包清单；仅版本标注 |
| `scripts/platform.ts`、`scripts/vitest-shared.ts`、`scripts/test-dom-environment.ts`、`types/client-build-environment/index.d.ts` | 上游同名路径 | 仅版本标注 |

Study 另维护 `patches/@deepseek-ai__dsh-typert-generator@0.4.0-rc.2.patch` 以支持根包 Host／Client 发现。根 `tsconfig.base.json` 去掉 `paths`，子模块 `tsconfig.base.client.json` 将 `typeRoots` 指向 `./types`。可用 `diff <(git -C plugins/dsh-study/upstream show HEAD:<路径>) plugins/dsh-study/<路径>` 核对上游差异。

`.agents/skills/` 中保留的本地技能会按需将上游工作流适配到本仓库，移除本仓库不存在的 `pnpm run lint`、缺失包引用和 CI／PR 栈步骤。父仓库 `scripts/` 下的检查脚本（`verify-md-wrap.ts`、`verify-md-links.ts`、`verify-doc-refs.ts`、`verify-package-readme-*.ts`、`verify-client-ui-i18n.ts`、`verify-no-unknown-casts.ts`、`verify-export-jsdoc.ts`、`verify-concrete-terms.ts`、`verify-public-repository-links.ts`、`verify-repository-references.ts` 与 `translation-pairing*.ts`）通过 `plugin-workspaces.ts` 扩展覆盖全部插件子模块，同时排除嵌套 `upstream/`、生成的 `plugin/`、`archive/` 与研究参考源码。

<a id="troubleshooting"></a>
## 本机排障速查

| 现象 | 处理 |
|---|---|
| 子模块目录为空或根命令提示未初始化 | 在父仓库执行 `git submodule update --init --recursive` 和 `pnpm run plugins:install` |
| 父仓库 `git status` 只显示子模块 dirty | 进入子模块查看状态，先在子模块提交并推送，再更新父仓库指针 |
| `Cannot find module .../remote` | 将对应 DSH 包加入 `devDependencies`，导入 `'<包>/remote'`，先运行 `build:host` |
| Shell 脚本里 `ls` 输出长格式列 | 改用 `command ls` 或 Shell 通配符 |
| 环境变量带 SOCKS 协议的 `all_proxy` 导致 `curl` 访问本地服务失败 | 访问回环或局域网地址时加 `--noproxy '*'`；`~/.dsh/.env` 中仅写 HTTP 代理地址 |
| 独立 Node 探测 Jev 返回 HTTP 451 | 用 `node --use-env-proxy`（或 `NODE_USE_ENV_PROXY=1`）配合本机 HTTP 代理 `http://127.0.0.1:10808` 复测，勿据此改换审核模型 |
| 市场插件详情无法连接 | 检查 `~/.dsh/.env` 代理配置以及 `raw.githubusercontent.com` 连通性 |
