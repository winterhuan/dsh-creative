# dsh-creative 开发交接

最后更新：2026-12-10。

本仓库统一管理 9 个独立 DSH 插件仓库、开发检查和交接文档，均已有发布包；Superagent 保留研究原型定位。插件源码仅在 `plugins/` 下的 Git 子模块中维护，父仓库记录各子模块的固定提交；本机 DSH 继续安装 GitHub 远程发布包。

## 目录

1. [现状速览](#1-现状速览)
2. [仓库结构](#2-仓库结构)
3. [与 DSH 的集成方式](#3-与-dsh-的集成方式)
4. [开发命令与构建流程](#4-开发命令与构建流程)
5. [在 DSH 中安装、调试和移除](#5-在-dsh-中安装调试和移除)
6. [依赖策略](#6-依赖策略)
7. [实际遇到的问题与解决方案](#7-实际遇到的问题与解决方案)
8. [从上游复制的文件及本地改动](#8-从上游复制的文件及本地改动)
9. [升级 DSH 版本清单](#9-升级-dsh-版本清单)
10. [已知限制与待办](#10-已知限制与待办)
11. [排障速查](#11-排障速查)
12. [本机环境变更记录](#12-本机环境变更记录)

## 1. 现状速览

Study `0.5.39` 的课堂入口在当前浏览器新标签页打开，登录由用户负责，见[课堂打开发布记录](HANDOFF-changelog.md#study-browser-links)。保留历史作答指导的针对练习、本地跟读文字核对和近七天回顾，规格与验证见[学习反馈发布记录](HANDOFF-changelog.md#study-learning-feedback)。右侧学习工作台保留成长探险册：回顾真实作答、领取成长印记并解锁主题收藏，支持可选家庭约定；规格与验证见[成长奖励发布记录](HANDOFF-changelog.md#study-learning-rewards)。个人档案、针对练习、知识库互动学习与生成课程、已有互动课程均保留，见[学习档案发布记录](HANDOFF-changelog.md#study-learning-profile)。

Study 默认复用 DSH 本地 SenseVoice 生成音频分句草稿，WAV／MP3／M4A 使用主机 FFmpeg 解码；分句按停顿生成、须人工核对，只有显式外部模式才上传原音。发布及安装验证见[本地语音记录](HANDOFF-changelog.md#study-local-speech)。

Study 支持最近学习回看与听读草稿恢复、待核对的语音分句草稿、教材关联建议与错题分组练习，见[学习接续发布记录](HANDOFF-changelog.md#study-learning-continuity)。教具真实作答、逐句听辨与跟读音频提交，以及错题提示和同类题练习见[作答发布记录](HANDOFF-changelog.md#study-tutoring-answers)。在当前 DSH 会话用 OpenMAIC 学课文、听读英语和重做错题，见[对话辅导发布记录](HANDOFF-changelog.md#study-openmaic-tutoring)。关联课页的原页注音默认折叠。支持按课文收录示范音频、原音播放、变速与循环，生成本课时默认选入并随教材上传，详情见[音频发布记录](HANDOFF-changelog.md#study-lesson-audio)；以学科书架展示已收录错题，按需预览原题并支持多区域与完整原图查看；核对与课本关联分步完成，连续核对后进入收尾；提供空录入清理并阻止未核对候选被提前结束，课本可修正学科；让错题书架按需加载并复用已校验目录，离开标签后暂停刷新，数据库变化使读取缓存失效；将同次录入的试卷照片按顺序合并识别，跨页题保留全部来源，失败保留原图和候选、人工修改不被覆盖；让停用教材同时从课本书架和「我的课本」隐藏，选择保存在电脑工作区并随 Phone 同步，配对设备列表每 3 秒自动更新；修复知识库加载时重复解析处理记录，并补齐 B 版课本书架、错题书架与课本管理的布局、真实统计及校对进度；自动整理课页顺序并选择完整清晰照片，排除项保留原图且可恢复；支持配置 Jev 接口与密钥，保留齐页课本自动审核、独立视觉复核、有限次修正与确认；奖励贴和模糊手写可省略，印刷教材仍须完整，临时失败持久化重试；上传与解析请求一并持久化，电脑最多并发解析 3 页，解析与整本处理分开运行；导入会话集中到独立后台项目，课本与错题页复用原有会话页面查看；电脑知识库分为「课本书架 → 错题书架 → 课本管理」三个同级标签，按科目整理错题并关联课本；手机统一在课本管理配对。发布与保留校验见 [Study 发布记录](HANDOFF-changelog.md#study-mistake-notebooks)。Phone `0.1.14` 提供学科列表、两步核对、固定底部操作与原图预览，第一张照片保存后才创建录入，取消拍摄不留空记录，支持空录入清理；先传齐试卷照片再提交一次整卷识别，保留拍摄顺序；同步电脑下架状态并区分连接与传输提示；对同一证书和工作区重复配对复用设备身份，随上传提交固定解析请求，断线重试不重复解析，包含课本正文同步与误报断线修复，保留分科错题本、整卷与单题录入、人工确认及课本关联，沿用 `0.1.6` 签名；原笔记库 GitHub 自动续期功能保留。

9 个插件仓库包含 10 个源码包。Study `0.5.39`、Shadow Mind `0.2.4`、Project Default Mode `0.1.10` 与 Model Options `0.1.10` 的开发依赖固定为 DSH `0.2.3-alpha.4`，上游参考为 `dsh-v0.2.3-alpha.4`；其他插件仍按第 6 节各自固定版本。`oh-story-dsh` fork 为 `0.1.32`（`@winterhuan/oh-story-dsh`）；Superagent 原型使用 `0.1.2` 包和 DSH `0.2.2-rc.5` 精确依赖，提供预构建 Git 发布包，不纳入发布包版本统一；`@winterhuan/dsh-antfarm` 发布版本为 `0.3.5`，固定 DSH `0.2.2-rc.5`，保留原版三个工作流、persona 身份与 SQLite 业务状态，每次尝试创建共享 standard 组合的全新 DSH Session，包含配置管理与运行界面；取舍见[原版 Agent 与存储决策](.agents/notes/implemented/architecture/2026-11-08-antfarm-original-agents-and-storage.zh.md)。技能查看器的 Host 与 Client 在一个仓库共同维护，随一个组合包安装。安装者使用[插件市场](https://winterhuan.github.io/dsh-creative/index.json)或各子模块 README 中的固定 Git 安装地址；开发者在下面的子模块目录修改源码。

## 2. 仓库结构

### 开发目录与源码归属

`plugins/` 下每个目录对应一个独立 GitHub 仓库，映射和固定提交由 `.gitmodules` 与 Git 子模块指针记录。父仓库没有另一份插件源码；`packages/winterhuan/` 已移除，`~/dsh-plugins` 不再作为工作目录。

| 子模块 | 源码目录（相对子模块根目录） | 构建后的安装目录 |
|---|---|---|
| [oh-story-dsh](plugins/oh-story-dsh/README.md) | `packages/dsh-plugin`；固定技能在 `packages/knowledge` | `packages/dsh-plugin`（需先构建） |
| [dsh-study](plugins/dsh-study/README.zh.md) | `src`（OpenMAIC）和 `src/student`（教材与课程） | 子模块根目录 |
| [dsh-project-default-mode](plugins/dsh-project-default-mode/README.zh.md) | `packages/winterhuan/project-default-mode` | `packages/winterhuan/project-default-mode` |
| [dsh-client-ui-settings-model-options](plugins/dsh-client-ui-settings-model-options/README.zh.md) | `packages/winterhuan/ui-settings-model-options` | `packages/winterhuan/ui-settings-model-options` |
| [dsh-skills-viewer](plugins/dsh-skills-viewer/README.zh.md) | `packages/winterhuan/skill-viewer`、`packages/winterhuan/ui-skill-viewer` | `plugin`（包含两个包） |
| [dsh-antfarm](plugins/dsh-antfarm/README.zh.md) | `src`（单包，包含 Host 与 Client 入口） | 子模块根目录（预构建固定 Git 发布包） |
| [dsh-media-desk](plugins/dsh-media-desk/README.zh.md) | `src`、`client` | 子模块根目录（含预构建 `dist/client.js`） |
| [dsh-shadow-mind](plugins/dsh-shadow-mind/README.zh.md) | `src`（单包，包含审查运行时、命令与预设入口） | 子模块根目录（预构建固定 Git 发布包） |
| [dsh-superagent-prototype](plugins/dsh-superagent-prototype/README.md) | `src`、`prompts`、`docs` | 子模块根目录（研究原型，预构建固定 Git 发布包） |

```text
dsh-creative/
├── plugins/              9 个独立 DSH 插件仓库的 Git 子模块
├── phone/                Student Android 应用与课本审核脚本的 Git 子模块
├── sites/personal-blog/  从 Wiki 明确选稿的独立静态博客
├── scripts/              批量命令、文档与代码检查
├── tests/                父仓库工具测试
├── docs/、.agents/       跨插件文档、协作规范与决策记录
├── archive/              历史快照，不参与构建与检查
├── upstream/             父仓库的只读 DSH 参考子模块
├── .worktrees/market-site/ 本机 gh-pages 检出，Git 忽略
└── .gitmodules           子模块地址与路径
```

每个插件子模块有自己的 `package.json`、锁文件和构建配置；其余原有 4 个仓库带只读 `upstream/`，Antfarm 使用父仓库的上游参考。父仓库的 pnpm workspace 不把子模块的包合并安装。Superagent fork 来自 `winterhuan/dsh-superagent-prototype`，保留原型的完整文档、提示词、Host／Client 源码与测试，便于对照其他插件的组合和开发方式；它仍是研究原型，通过市场发布并安装到独立 `superagent` profile。`.worktrees/market-site` 是本机保留的独立 Git 检出，属于 `winterhuan/dsh-creative` 的 `gh-pages` 分支，仅维护 `index.json` 和 `plugins.txt`，不是插件子模块；新克隆不会自动创建它。

[个人博客](sites/personal-blog/README.zh.md)独立于 DSH 插件，使用自己的依赖和锁文件；根目录的 `blog:dev`、`blog:build` 与 `blog:check` 调用其工具链。文章从明确指定的 Wiki 只读导出，网站构建使用已选稿快照。

[手机课本录入](phone/README.zh.md)在 `phone/` 子模块维护，对应 `winterhuan/dsh-student-phone`，使用独立 Gradle 工具链，不参与根目录的插件批量命令。课本资料 `phone/textbooks/`、验收材料 `phone/evidence/` 和本机 SDK 配置 `phone/local.properties` 保留在本地并由该子模块忽略，迁往其他机器时须另行备份。

### 开发与发布规则

1. 在目标子模块内修改源码、测试和配套文档。开始时核对该仓库的 remote、分支与未提交改动；新克隆的子模块可能处于 detached HEAD，开发前切换到工作分支。
2. 各插件独立安装依赖、构建和测试；父仓库批量命令依次调用各插件脚本，任何失败都会停止。技能查看器只编辑两个源码包，由构建生成 `plugin/`，不直接修改生成目录。
3. 先在子模块提交并推送改动，再在父仓库提交该子模块路径的指针更新。父仓库提交不会包含子模块内未提交的文件；其他机器应能从远程获取所记录的提交。不要在存在未保存改动时强制更新或重置子模块。
4. Study `0.5.39` 与项目默认模式 `0.1.10` 单独发布；Oh Story fork 保留自身发布流程和版本；其余原有 4 个仓库的 5 个包在统一升级时保持版本一致，核对包清单、锁文件、预构建安装内容和 Release。Antfarm 按独立版本发布并加入市场。已发布标签不覆盖；市场插件仓库保留 `dsh-plugin` topic。先发布插件，再按[官方市场文档](https://deepseek-harness.github.io/deepseek-harness/guide/plugin-market)更新 `gh-pages` 索引中的版本、固定提交、安装路径和兼容声明；验证远程安装及详情页后更新日常 profile。

Media Desk fork 在 `winterhuan/dsh-media-desk` 维护，包名为 `@winterhuan/dsh-media-desk`，发布版本为 `2.7.0-winter.15`。双语使用指南随包提供；固定 Git 包包含浏览器产物，安装不运行构建。包的 `typecheck` 为 JavaScript 语法检查，JSX 由构建解析，不提供静态类型检查；开发和验证边界见[包说明](plugins/dsh-media-desk/README.zh.md)。

## 3. 与 DSH 的集成方式

插件组合包通过 `package.json` 中的 `dsh.bundle.patch` 激活，客户端通过 `dsh.client` 提供预构建脚本。技能查看器组合包随包包含 Client；不需要分别安装两个包。具体功能、Remote 与安装配置由[子系统索引](docs/subsystems/README.zh.md)和各插件 README 维护。

## 4. 开发命令与构建流程

使用 Node 24（兼容 Node `^22.19.0 || >=24`）和 pnpm 11.7.0。在父仓库根目录初始化：

```sh
git submodule update --init --recursive
pnpm install
pnpm run plugins:install
```

`plugins:install` 对每个子模块运行 `pnpm install --frozen-lockfile`。嵌套的 `upstream/` 提供客户端测试源码；插件构建依赖发布版 DSH 包。修改依赖时在对应子模块更新并提交其锁文件。

```sh
pnpm run typecheck
pnpm run build
pnpm test
pnpm run doc-sync
pnpm run hygiene
```

根 `typecheck` 检查父仓库脚本并调用每个插件的类型检查；`build` 调用每个插件的构建；`test` 运行插件测试和父仓库工具测试。文档及代码检查遍历子模块源码，排除预构建产物、依赖、归档和嵌套上游。仅修改一个插件时，在该子模块根目录执行其 README 中的命令；不需要重建其他插件。

Oh Story 在 `plugins/oh-story-dsh` 跟踪 `winterhuan/oh-story-dsh`，上游为 `zenstory-ai/oh-story-dsh`；包为 `@winterhuan/oh-story-dsh`，源码在 `packages/dsh-plugin`，四套固定技能在 `packages/knowledge`。父仓库发现该两层包目录并调用它的安装、类型检查、构建和测试；`clean` 仅执行插件声明的同名命令。开发与验收按其 `AGENTS.md` 运行 `pnpm verify`，保留自身文档与知识资产规则；本仓库的集成说明见[创作子系统](docs/subsystems/writer.zh.md)。

Story 的工作台和创作行为跟随上游 `v0.1.28`（`eedf5dc9179f5e5a69dffecd19643f890ed5f977`），fork 只维护官方 Ego 技能接入、包名及预构建固定 Git 安装适配。空工作区采用上游欢迎引导，识别到创作项目后展开工作台；`openEmptyWorkbench` 已从开发源码移除。发布仍将 `packages/dsh-plugin/lib` 与源码一起提交，验证和打 Tag 后再更新市场；开发源码变更需先在独立 profile 验证，不会自动更新日常远程安装。

Superagent 使用独立 `pnpm-workspace.yaml` 和冻结锁文件，父仓库批量命令运行它的安装、类型检查、构建与测试。它的 README 按父仓库标准维护双语；作为导入的研究参考，源码保留自身检查，不参与父仓库 UI 文案、unknown 类型断言和导出 JSDoc 检查。源码中的文档引用先核对所属子模块，再核对父仓库。

Antfarm 由 `.gitmodules` 自动加入批量命令，使用自己的冻结锁文件。根检查通过统一包发现覆盖其单包 `src`、README、导出 JSDoc 与 UI 文案；README、DESIGN 和 PARITY 均进入双语配对检查。`0.3.0` 的验证范围见 [Antfarm 功能对照](plugins/dsh-antfarm/PARITY.zh.md)。隔离 Web 的确定性验收完成三个工作流、20 个独立原生子会话与 20 次 Bash 调用；固定 Git 远程安装另完成 feature-dev、7 个独立子会话与 7 次 Bash 调用，并核对发布包、配置和浏览器。工作流证据保存在 `~/.dsh/backups/antfarm-release-20261109-0.3.0/evidence/`；scoped 包名、远程安装与组件加载验证保存在 `~/.dsh/backups/scoped-plugins-release-20261109/`。真实模型、在线 GitHub 交付与 Linux／Windows 尚未验证；CLI 正常退出不代表 Run 已接受完成。

Antfarm `0.3.2` 在全局看板提供项目会话选择、团队配置和任务启动；Agent 名称、模型、超时与人设可直接编辑，高级入口保留完整 YAML。隔离 Web 完成浅色／深色、配置保存与重启重载，以及确定性 feature-dev 的 7 次原生 Session／Bash；74 项测试通过。验收材料保存在 `~/.dsh/backups/antfarm-usability-release-20261109-0.3.2/evidence/`。

Antfarm `0.3.3` 明确区分成功、审核退回与执行失败，传递恢复指导并保留工作区学习。固定 Git 远程安装的确定性 Headless 验收完成 11 个独立原生 Session 与 11 次 Bash 调用；81 项测试通过，本地 Web 重启和浏览器加载通过，16 个历史文件与 SQL 业务记录保持不变。证据保存在 `~/.dsh/backups/antfarm-release-20261109-0.3.3/evidence/`。

跨平台检查与真实预览按 [Linux 验收流程](docs/developer/linux-acceptance.zh.md)执行；每次记录待验收提交、阶段退出码和浏览器证据。

## 5. 在 DSH 中安装、调试和移除

日常 profile 使用 GitHub 远程发布包。Oh Story `0.1.32` 的固定来源为 `github:winterhuan/oh-story-dsh#5c3d5823efc8a49a4666b4cb78e215b4e16b126e&path:/packages/dsh-plugin`。日常 `web` 安装 `@winterhuan/dsh-shadow-mind@0.2.4`，固定来源为 `github:winterhuan/dsh-shadow-mind#786c523fa74d9fddc4953b44956f61d6a8dd7793`。父仓库或子模块中的本地改动不会自动更新日常安装。通过「插件 → 发现」的市场索引或插件 README 中的固定 Git 地址更新，再重启服务并硬刷新浏览器。

<a id="independent-service-profiles"></a>

Windows、macOS、Linux 与 WSL 的统一入口为 `dsh-sre`，安装及原生控制器在 [ops/dsh-sre](ops/dsh-sre/README.zh.md) 维护。安装、更新和启停均针对所属 profile。

Windows 和 macOS 本机日常保留两个入口：`web:3080` 集中 Oh Story、Media Desk、Antfarm 和已有通用工具，`student` 保留独立学习模式（Windows 为 3084，本机 macOS 为 3082，以所属服务控制器为准）；Superagent 按需启动。Windows 的 `~/.dsh/services/windows-config.json` 与 macOS 的 `~/.dsh/services/config.json` 均设置 `dailyProfiles: ["web", "student"]`，省略目标的状态和显式 `all` 只操作这两个服务；Windows 的默认 `url` 也使用日常组。Superagent 使用 `dsh-superagent start`；Windows 博客独立使用 `dsh-blog`。Web 与 Student 使用 Student 页面配置的 `me` provider，凭据通过同一个 DSH home 解析。

Windows 的 Story、Media、Antfarm 会话与工作区登记合并到 `~/.dsh/profiles/web/data/`，原项目文件继续使用原路径；Antfarm 运行库位于其中的 `antfarm/`。旧 profile 已停止并移至 `~/.dsh/archived-profiles/`，不再作为日常入口。macOS 的 Web 会话和工作区登记同样保存在 `~/.dsh/profiles/web/data/`，原全局数据、独立 profile 和旧 Writer 数据保留用于恢复；Story、Writer、Media、Antfarm、Superagent 已停止，五个登录启动项保存在 `~/.dsh/services/disabled-launch-agents/`。Linux／WSL 保留独立 profile，端口映射如下（macOS 旧入口仅按需使用）：

| 插件 | 日常 profile | 本机端口 | 服务脚本 | 会话与存储根 |
|---|---|---|---|---|
| Oh Story | `story` | `3081` | `~/.dsh/bin/dsh-story` | `~/.dsh/profiles/story/data/` |
| 旧版 Writer `0.2.8`（macOS） | `writer` | `3086` | `~/.dsh/bin/dsh-writer` | `~/.dsh/profiles/writer/data/` |
| Media Desk | `media` | `3085` | `~/.dsh/bin/dsh-media` | `~/.dsh/profiles/media/data/` |
| Student | `student` | `3084` | `~/.dsh/bin/dsh-student` | `~/.dsh/profiles/student/data/` |
| Superagent | `superagent` | `3082` | `~/.dsh/bin/dsh-superagent` | `~/.dsh/profiles/superagent/data/` |
| Antfarm | `antfarm` | `3083` | `~/.dsh/bin/dsh-antfarm` | `~/.dsh/profiles/antfarm/data/` |

各服务脚本均支持 `start`、`stop`、`restart` 和 `status`；登录启动尊重手动停止。更新后使用对应服务脚本重启，再硬刷新该端口的浏览器页面。

macOS 日常 Web 与 Student profile 仍使用 DSH `0.2.2-rc.5`。alpha4 仅用于四个插件子模块的隔离开发与验收，未替换日常安装。Web 默认 Standard，保留原 Story 的 `writer` 兼容模式以恢复旧会话；Student 默认学习模式。Web 合并了原全局、Story、Writer、Media、Antfarm 的会话和工作区登记，附件继续使用全局 `~/.dsh/attachments/`，书稿、Wiki 与学习档案沿用原项目路径。迁移备份和文件校验记录位于 `~/.dsh/backups/two-profiles-macos-20261126-225822/`。WSL 的 Story 仍使用独立 profile，配置、存储和备份见 [Story profile 迁移记录](HANDOFF-changelog.md#story-profile-wsl)。

macOS 日常 Student 安装 `@winterhuan/dsh-study@0.5.36` 的固定远程提交，Jev 接口与密钥、OpenMAIC 授权在「插件 → 内置插件配置 → Study」填写。教材选页后，学习会话展示按教材编排的场景、台词、孩子的动作和作答反馈。用户确认完整要求后，插件上传所选正文和页图并提交制课。课程列表可打开原课堂、读取官方结果和媒体警告；「聊聊这课」与「讲讲这题」将上下文追加到输入框，用户发送后开始辅导。教学卡片、互动工具和幻灯片显示在回复下方。琪琪工作区保留已确认档案和四本教材，首次切换已清理旧学习记录与 Student 学习备份。换包保留原 preset、配置、凭据和记录路径，发布与保留校验见 [Study 发布记录](HANDOFF-changelog.md#study-mistake-notebooks)。管理网页保持 `127.0.0.1:3082`，同一进程在 `192.168.1.5:3082` 提供手机课本 HTTPS 接口；配对、Markdown 校对与原图保存见 [Student 包说明](plugins/dsh-study/README.zh.md)。

WSL 日常 Antfarm 已更新至 `0.3.5`，使用固定 Git 发布包；运行库、人设工作区和工作流配置位于 `~/.dsh/profiles/antfarm/data/antfarm/`。迁移保留日常项目的原会话，记录见 [Antfarm profile 拆分](HANDOFF-changelog.md#antfarm-profile-migration)。

Superagent `0.1.2` 使用 `winterhuan/dsh-superagent-prototype` 的预构建固定 Git 发布包，并加入插件市场。业务库与 Ticket 工作目录保留在 `~/.dsh/state/superagent/`。远程安装、源码开发与更新见 [Superagent 安装说明](docs/user/superagent-installation.zh.md)。发布与数据备份见 [Superagent 发布记录](HANDOFF-changelog.md#superagent-git-market-release)。

macOS 日常 `superagent` profile 已接入 Media Desk 共用 skill，飞书创作工单可以保存成稿和媒体，并返回作品 ID、Notes 路径及接收回执。接入配置见 [Media Desk 技能](plugins/dsh-superagent-prototype/docs/006-deployment.zh.md#media-desk-技能)，本机验证见 [接入记录](HANDOFF-changelog.md#superagent-media-desk-integration)。

WSL 日常 `student` 从 `v0.2.6` 对应的固定 Git 提交安装 `@winterhuan/dsh-student`，以 Web 界面独立启动，默认使用 Student 学习模式。原生对话与工作区登记位于该 profile 的 `data/`；macOS 的琪琪学习档案位于 `/Users/winter/workspace/qiqiStudy/.study/`，本轮未更新 macOS 安装。左侧栏提供学习工作台，学习内容与原生辅导对话并排显示；旧版档案可浏览和预览打印，保存新数据前由家长在对话中确认迁移。`qiqiStudy` 已迁入格式 2，档案编辑与保存通过日常 Web 验证。工作台提供四个直接入口，窄窗口可切换学习内容和助手；家长档案底部的「作答记录资料（可选）」默认收起，可集中整理或按题核对，缺失事实保留未知。发布与备份见 [Student 旧档案显示修复](HANDOFF-changelog.md#student-legacy-display)，数据迁移见 [琪琪学习档案迁移](HANDOFF-changelog.md#student-full-migration)，服务拆分见 [Student 独立 profile](HANDOFF-changelog.md#student-profile-migration)。

WSL 独立 `media` profile 安装了 `@winterhuan/dsh-media-desk@2.7.0-winter.15`，来源为 `github:winterhuan/dsh-media-desk#7bbda83f57f481acee0357f0513d982068c86b73`。原生会话和工作区登记保存在 `~/.dsh/profiles/media/data/`，业务数据沿用 `~/.dsh/media-desk/`，作品文件沿用 `~/wiki/notes/`；日常 `web` 不加载 Media Desk。原生创作与 Notes 存储的首次发布见 [Media Desk 原生创作发布记录](HANDOFF-changelog.md#media-desk-native-release)；标题文件名、隐藏历史与本机整理验收见 [Notes 整理记录](HANDOFF-changelog.md#media-desk-readable-files)；保存日志简化见 [单日志记录](HANDOFF-changelog.md#media-desk-single-journal)；聊天回执展示移除见 [聊天简化记录](HANDOFF-changelog.md#media-desk-chat-simplification)；全局复盘空 ID 读取与真实模型验收见 [复盘验收记录](HANDOFF-changelog.md#media-desk-review-empty-id)；复盘读隔离、单篇刷新和本机升级验收见 [Media Desk 发布记录](HANDOFF-changelog.md#media-desk-winter10)。

macOS Web 从固定 Git 提交安装 Oh Story `5d54ddc54e818f7079f18774b0327c9833f650e2`（`packages/dsh-plugin`）、Media Desk `8e8fd08796b27dbdd08f2b937289dab8b73f3a6c` 和 Antfarm `18a000c5d823ea14aeb0b4921903c1eef6259a85`，包含对应提交的预构建产物。Media Desk 业务数据仍位于 `~/.dsh/media-desk/`，作品仍位于 `~/wiki/notes/`；需要 Host 的执行适配须显式指定 `--url http://127.0.0.1:3080 --login-log ~/.dsh/logs/dsh-web.log`。只读 CLI 的离线数据路径保持不变，技能首次发布见 [Media Desk skill 发布](HANDOFF-changelog.md#media-desk-skill-release)。

开发使用独立 profile。先在目标子模块构建，然后安装第 2 节表中的本地目录。以 Oh Story fork 为例：

```sh
cd ~/dsh-creative/plugins/oh-story-dsh
pnpm run build
dsh --profile creative-dev --from-default-profile web --dump-config > /dev/null
dsh plugin --profile creative-dev add ~/dsh-creative/plugins/oh-story-dsh/packages/dsh-plugin
dsh --profile creative-dev --dump-config | rg '^# == @winterhuan/oh-story-dsh|name: .@winterhuan/oh-story-dsh'
dsh --profile creative-dev --host 127.0.0.1 --port 0 --no-open
```

链接安装使用 `link:`；修改源码后重新构建，停止并重启该开发进程，再硬刷新浏览器。技能查看器需在 `plugins/dsh-skills-viewer` 构建并链接 `plugin/`，Host 与 Client 单次安装。移除使用 `dsh plugin --profile creative-dev remove @winterhuan/oh-story-dsh`。

隔离验证可为每条 DSH 命令指定独立 `DSH_HOME`。首次打开浏览器前，将临时 profile 的 `workspace-controller.config.documentsDirectory` 指向临时目录，避免使用默认 Documents 工作区。UI 行为必须在真实 DSH 中验证，单元测试不能代替浏览器验收。Antfarm 开发使用 Web 的 Agent Preset 组合；DSH `0.2.2-rc.5` 没有 TUI 应用入口，终端验收使用 Headless；默认 headless 缺少原生 Agent Preset 注册器与 parent preset，自定义 headless 必须先补齐两者，不能仅添加 Antfarm bundle。

现有 Instabox 使用独立 `cloud-preview` profile；环境、登录入口、服务操作及 HTTPS 代理配置见[云端 DSH 预览参考](docs/user/cloud-dsh-preview.zh.md)。

本机日常 Web 由 `~/.dsh/bin/dsh-webctl` 管理；重启会轮换 token。launchd 不继承终端代理，`~/.dsh/.env` 按 [DSH 代理指南](upstream/docs/user/guide/network-proxy.zh.md)设置 HTTP 代理；「发现」详情需能访问 `raw.githubusercontent.com`。不要用裸 npm 包名的 `plugin-update` 覆盖 Git 安装。

## 6. 依赖策略

父仓库文档工具通过 `pnpm-workspace.yaml` 的 override 将 `micromark-util-types` 固定为 `2.0.3`，让 Markdown 解析器与 GFM 扩展共享同一份 `TokenTypeMap` 类型扩展；依赖安装使用根目录锁文件。插件子模块仍使用各自的依赖与锁文件。

DSH 依赖按插件逐包精确固定，不使用 `*` 或 `latest`。Study、Shadow Mind、Project Default Mode 与 Model Options 当前使用 `0.2.3-alpha.4`、上游标签 `dsh-v0.2.3-alpha.4`、`@deepseek-ai/cordis ~4.2.0-alpha.3`、`cordis-plugin-{group,include,loader} ~1.2.0-alpha.3` 和 `@deepseek-ai/schemastery ~3.20.0-alpha.3`；Study 还要求 Node `^24.22.3 || >=26.13.1`。Antfarm、Media Desk、Skill Viewer、Superagent 与 Oh Story 的依赖继续按各自清单固定，其中 Antfarm 的 DSH 运行时仍为 `0.2.2-rc.5`。改版本时只迁移获准的插件，并同步核对对应依赖、锁文件、Typert 补丁和上游标签。

四个 alpha4 子模块分别保留自己的 Git 分支与改动。其 Host、Client、Typert 和 DSH 集成在各自子模块的 README 与验收记录中维护；更新日常 macOS 或 WSL profile 前，先完成独立 profile 验收并单独核对用户数据。

`dsh-superagent-prototype` 是研究参考例外，保留原型的独立工具链，包版本为 `0.1.2`，DSH 开发依赖、对等依赖及宿主版本均固定为 `0.2.2-rc.5`，不加入现役插件的版本统一。预构建发布包安装到独立 profile，本地开发仍可构建和链接；Host、面板与原有执行器的 Bash、文件读取及 transcript 已在 DSH `0.2.2-rc.1` 验证；真实模型执行需单独验证。本机兼容性修复备份与证据在 `~/.dsh/backups/superagent-host-compatibility-20261116-204446/`。

Antfarm `0.3.5` 的依赖及生成 Remote 使用精确 DSH `0.2.2-rc.5`。包版本独立管理，Git 发布包包含预构建产物并免于安装时运行构建脚本。职责、宿主前提和验证范围见 [Antfarm 子系统](docs/subsystems/antfarm.zh.md)。

`oh-story-dsh` fork 保留上游的兼容范围和冻结锁文件，开发 DSH 依赖固定为 `0.2.2-rc.5`；不为匹配其他插件改写其 peerDependencies。

新使用 `ctx.remote.<命名空间>` 时，将提供它的 DSH 包加入该插件的 `devDependencies`，并添加 `import type {} from '<包>/remote'`。外部 Remote 仍需由客户端显式挂载。

## 7. 实际遇到的问题与解决方案

17 个迁移问题及原因保存在 [HANDOFF-problems.md](HANDOFF-problems.md)。原 monorepo 的完整构建说明、历史验证与迁移前布局保存在 [归档交接](archive/docs/monorepo/HANDOFF.md)，只用于历史核对；当前源码路径以第 2 节为准。

## 8. 从上游复制的文件及本地改动


构建、客户端测试辅助文件与客户端环境类型仅在各插件子模块维护。Study、Shadow Mind、Project Default Mode 与 Model Options 的拷贝基线为 `dsh-v0.2.3-alpha.4`；Antfarm 与仍兼容 rc.5 的包保留各自的 `dsh-v0.2.2-rc.5` 基线。下表路径相对子模块根目录，记录 Study 的适配；`clientBundle()` 接收包目录，各插件的 tsdown 配置传入包根目录。`scripts/modules/src/assets.ts` 定义包资源媒体类型、导出名、修订号与浏览器引用路径，`scripts/modules/src/chunks.ts` 定义构建分块文件名。

| 子模块内文件 | 上游来源 | 本地改动 |
|---|---|---|
| `scripts/tsdown.client.ts` | `packages/client/tsdown.client.ts` | 内联 `optionalStringArray` 和 `stripClientSuffix`；`platform`、构建环境、实验包策略与隔离改为子模块内相对导入；`REPOSITORY_ROOT` 使用 `new URL('..', import.meta.url)` |
| `scripts/modules/src/assets.ts` | `packages/client/modules/src/assets.ts` | 无（alpha4 模块源码） |
| `scripts/modules/src/chunks.ts` | `packages/client/modules/src/chunks.ts` | 无（alpha4 模块源码） |
| `scripts/client-build-environment.ts` | `scripts/client-build-environment.ts` | 从 `CLIENT_ARTIFACT_PATTERNS` 删除 `apps/web/dist/**/*`；保留 alpha4 上游已有的插件资源模式 |
| `scripts/bundle-input-isolation.ts` | `scripts/bundle-input-isolation.ts` | 仅版本标注 |
| `scripts/experimental-package-policy.ts` | `scripts/experimental-package-policy.ts` | 仅版本标注 |
| `scripts/platform.ts` | `packages/client/web/src/platform.ts` | 仅版本标注 |
| `scripts/vitest-shared.ts` | `vitest.shared.ts` | 仅版本标注 |
| `scripts/test-dom-environment.ts` | `scripts/test-dom-environment.ts` | 仅版本标注 |
| `types/client-build-environment/index.d.ts` | `scripts/types/client-build-environment/index.d.ts` | 仅版本标注 |

Antfarm 继续使用 rc.5 版本的独立构建副本。它维护相同文件路径，但不与 alpha4 基线的 Study 文件逐字同步；Antfarm 的 `scripts/generate-remote.ts` 另以临时 workspace 运行 Typert 生成器并将产物写回本包，不修改上游源码。

Study 在根目录构建单包；`patches/@deepseek-ai__dsh-typert-generator@0.2.3-alpha.4.patch` 保留 npm 协议适配，并让生成器发现根包与 Host／Client 配置，仅将 `src` 识别为包内源码。补丁应用到构建依赖，不修改 `upstream/`。

Shadow Mind 使用同一 alpha4 客户端构建基线，并维护本包的 `clientBundle(import.meta.dirname, [], { hostPhase: true })` 配置以生成 Host/Client 两张构建面。`ShadowMind` 本身继承 `TypertRemoteService` 并提供按 Session 授权的 `shadowMind/snapshot`，Client 通过生成的 `./remote` 描述挂载；bundle 只加载一次 Shadow Mind Host 服务。审查策略在 preset scope 安装只暴露只读工具的 `NativeToolRegistry`，执行限制继续通过 `ctx.tools.guard()`；工具清单读取使用 `ctx.tools.getAll(agent)`。插件记录 API 和 Session 构造由 `dsh-session-store`、`dsh-session-data` 提供，测试使用 `ArraySessionData` 与 `Session.fromData()`。Client 控件从 `@deepseek-ai/dsh-client-ui-primitives/client` 导入。它额外在 `vitest.config.ts` 内置标准装饰器预转换，以便测试 Typert Remote 源码；`lightningcss`、`react`、`zustand` 和 `immer` 是其 Client 构建所需的开发依赖。隔离 tarball profile 已通过类型检查、29 项测试、包检查、真实 DSH Host 启动和 Chrome 页面加载；发布后已更新日常 `web` 并完成服务、配置和页面健康检查。

父仓库保留 `oh-story-dsh` 的上游源码、文档格式和固定知识资产，以其 `pnpm verify` 执行自身检查；本地源码风格、README 模板、双语配对及措辞检查不覆盖该 fork，父仓库的集成说明与指向它的链接照常检查。`scripts/verify-concrete-terms.ts` 排除 `archive/` 与此 fork；`verify-md-wrap.ts`、`verify-md-links.ts` 和三个 README 检查使用同一 fork 范围。

`scripts/verify-package-readme-model-experience.ts` 的 Skill Viewer 允许列表路径使用 `plugins/dsh-skills-viewer/packages/winterhuan/{skill-viewer,ui-skill-viewer}`。

参照上游写的配置文件（没有首行标注）：

| 文件归属与路径 | 参照的上游文件 | 差异 |
|---|---|---|
| 父仓库与子模块的 `tsconfig.base.json` | `tsconfig.base.json` | 去掉 `paths` |
| 子模块的 `tsconfig.base.client.json` | `tsconfig.base.client.json` | `typeRoots` 指向子模块的 `./types` |

对比上游当前版本：

```sh
diff <(git -C plugins/dsh-study/upstream show HEAD:packages/client/tsdown.client.ts) plugins/dsh-study/scripts/tsdown.client.ts
diff <(git -C plugins/dsh-study/upstream show HEAD:scripts/client-build-environment.ts) plugins/dsh-study/scripts/client-build-environment.ts
```

### `.agents/skills`（与上游同名的 skill）

`.agents/skills/` 下 11 个与上游同名的 skill 也是拷贝。链接指向本仓库已有的文档时保留本仓库路径；指向上游独有的文档、包或笔记时加 `upstream/` 前缀。比对方式：

```sh
tmp=$(mktemp -d) && git -C upstream archive dsh-v0.2.2-rc.1 .agents/skills | tar -x -C "$tmp" \
  && diff -r "$tmp/.agents/skills" .agents/skills
```

除链接以外的本地改动：

| skill | 本地改动 |
|---|---|
| `agent-experience`、`dsh-ci-test-reliability`、`dsh-prose-standard`、`dsh-translate-docs`、`dsh-trim-cot-leakage` | 仅链接前缀（`agent-experience` 在上游是符号链接，这里是普通文件） |
| `dsh-archive-agent-notes`、`dsh-doc/references/review.md`、`dsh-find-simplifications` | 删掉本仓库没有的 `pnpm run lint`；`dsh-find-simplifications` 另加 invariants 补充说明 |
| `dsh-client-ui-ux` | 去掉引用本仓库没有的 `dsh-error-handling`、`dsh-responsive-ui` 的段落 |
| `dsh-doc` | 去掉网站发布，以及 `persistence-release`、`persistence-format`、`upgrade-guide` 三个本仓库没有的模板及其章节 |
| `dsh-code-review`、`dsh-pre-push-checks` | 按本仓库无 CI、无 PR 栈、无 lint 的流程改写检查步骤；`dsh-code-review` 另保留「DSH 不再发布 `dsh-invariants`」一条 |

### 父仓库检查脚本的子模块适配

| 文件 | 本地改动 |
|---|---|
| `scripts/verify-md-wrap.ts`、`scripts/verify-md-links.ts` | 扫描子模块根 README、父仓库 `docs/`、子模块 `plugins/*/docs/` 和嵌套包文档；Oh Story 保留自身文档检查，父仓库指向它的链接照常检查 |
| `scripts/verify-doc-refs.ts` | 通过统一包发现扫描根 `src` 与嵌套包源码中的父仓库文档引用 |
| `scripts/verify-package-readme-summaries.ts`、`scripts/verify-package-readme-limitations.ts`、`scripts/verify-package-readme-model-experience.ts` | 包发现覆盖子模块根 `src` 与两层、三层包目录；Oh Story 保留自身 README 检查；Antfarm 采用包含模型可见内容、Token 与 KV Cache 影响的结构化模型体验 |
| `scripts/verify-client-ui-i18n.ts`、`scripts/verify-export-jsdoc.ts` | 通过统一包发现检查子模块根 `src` 与嵌套包的客户端文案、导出声明 |
| `scripts/verify-client-ui-i18n.ts`、`scripts/verify-no-unknown-casts.ts`、`scripts/verify-export-jsdoc.ts` | 通过 `plugin-workspaces.ts` 的明确路径约定排除 Superagent 与 Oh Story 的参考源码；README 规则独立管理，包脚本照常检查 |
| `scripts/verify-concrete-terms.ts`、`scripts/verify-no-unknown-casts.ts`、`scripts/verify-public-repository-links.ts` | 使用 `plugin-workspaces.ts` 合并父仓库与插件 Git 文件清单，排除插件发布产物 |
| `scripts/verify-repository-references.ts` | 合并父仓库与插件 Git 文件清单，逐文件提取候选位置与哈希，不保留全仓正文；根目录 `/output/` 验收产物由 `.gitignore` 排除，显式跟踪文件仍检查；候选统一查询本地 Git 对象 |
| `scripts/translation-pairing-record.ts` | 在子模块自身的仓库路径下计算双语记录，保持独立检出与父仓库检查一致 |
| `scripts/translation-pairing-git.ts` | 暂存区检查读取子模块固定提交中的文档，保持父仓库链接与双语记录一致 |
| `scripts/translation-links.ts` | 结构检查识别插件 README 指向父仓库已存在双语文档的 GitHub 链接，保留语言、分支和锚点语义 |
| `scripts/translation-pairing.ts` | 排除嵌套 `upstream/`、生成的 `plugin/` 和本地市场检出，纳入 `plugins/*/docs/` 全部文档及子模块根 README、DESIGN、PARITY 与 GUIDE 双语对 |

`plugin-workspaces.ts`、`run-plugins.ts` 和 `run-checks.ts` 为本仓库自有脚本；统一包发现包含实际有 `src` 的子模块根清单以及嵌套包，排除 workspace 空根。检查和批量命令在插件子模块未初始化时失败，不能以空扫描通过。

## 9. 升级 DSH 版本清单

逐个插件更新依赖、锁文件、typert 补丁和嵌套上游引用，按其 README 完成类型检查、构建和测试，并在真实 DSH 验证受影响行为。随后更新父仓库的工具依赖、参考上游指针及第 8 节的拷贝记录；子模块提交推送后，再提交父仓库指针。市场兼容声明随正式发布更新。

## 10. 已知限制与待办

- 子模块指针与市场版本分别管理：父仓库可以指向尚未发布的开发提交，日常 DSH 仍使用市场固定提交。
- Git 初始化只检出代码，依赖安装需分别执行；父仓库检查在插件未初始化时失败。
- `archive/` 和旧本地备份不作为开发来源，也不自动同步。迁移备份中保留先前的未提交工作；恢复时逐项核对，不能整体覆盖子模块。
- 客户端构建的 CSS 类名哈希与注释可能随绝对检出路径变化；搬迁后的纯路径产物差异需单独核对，不能据此判断业务源码变化。
- 父仓库没有 CI；Antfarm 子模块配置 Node 22／24 的 GitHub Actions 检查。浏览器验证仍由提交者在真实 DSH 中完成。

## 11. 排障速查

| 现象 | 处理 |
|---|---|
| 子模块目录为空或批量命令报告未初始化 | 在父仓库执行 `git submodule update --init --recursive` |
| 子模块测试缺依赖或缺上游源码 | 完成递归初始化和 `pnpm run plugins:install` |
| 父仓库只显示子模块 dirty，未列出内部文件 | 进入该子模块查看 Git 状态，先提交子模块，再提交父仓库指针 |
| 本地改动未出现在日常 DSH | 本地开发用独立 profile；日常 profile 需要更新远程发布版本 |
| `Cannot find module .../remote` | 补对应 DSH 包的类型导入，先构建 Host 生成 typert 声明 |
| 市场详情无法连接 | 检查服务进程的代理设置和 `raw.githubusercontent.com` 连通性 |
| Jev 审核或独立 Node 探测返回 451 | 先按[本机网络排障](HANDOFF-problems.md#问题-14本机环境问题)核对 HTTP 代理；独立 Node 用 `--use-env-proxy` 复测，勿直接改换审核模型 |

## 12. 本机环境变更记录

WSL 当前全局 DSH 为 `0.2.2-rc.5`，9 个插件的发布与日常服务验收见[rc.5 升级记录](HANDOFF-changelog.md#dsh-rc5-all-plugins)。Study、Shadow Mind、Project Default Mode 与 Model Options 的 alpha4 开发迁移尚未更改日常服务。历次发布、远程安装与环境变更见 [HANDOFF-changelog.md](HANDOFF-changelog.md)。记录中的 `~/dsh-plugins` 是历史位置；其发布材料与旧仓库副本已移至 `~/.dsh/backups/submodule-migration-20261107-220104/publication-workspace/`，原 monorepo 源码在同级 `monorepo-working-copy/`，另有源码压缩包和迁移前 Git diff。市场检出现位于 `.worktrees/market-site/`。

2026-11-15：Student [v0.2.3](https://github.com/winterhuan/dsh-student/releases/tag/v0.2.3) 已更新市场及日常三个 profile，Web 重启与浏览器验收通过；57 条作答和 83 个学习文件字节保持不变，其他直接依赖与用户补丁保留。类型检查、构建、277 项测试与规范检查通过。备份及证据：`~/.dsh/backups/student-record-notice-20261115-ngRFT8/`。

2026-11-15：Student [v0.2.4](https://github.com/winterhuan/dsh-student/releases/tag/v0.2.4) 已发布、更新市场并从远程标签安装到独立 `student` 服务；3084 重启与硬刷新验收通过。类型检查、构建、280 项测试和规范检查通过；文档检查 15/16 项通过，剩余为既有提案的失效链接。配置及 83 个学习文件逐字节保留。备份与证据：`~/.dsh/backups/student-release-0.2.4-20261115-180234/`。

2026-11-15：Writer [v0.2.0](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.0) 发布小说创作工作台，市场索引固定到提交 `97958677a4aca0b7afbd4bd269e795539180cf74`；`web` 与 `headless` 均从远程标签安装，Web 重启。类型检查、构建、225 项测试、16 项文档检查和 3 项规范检查通过；浏览器确认工作台、作品登记、分析资料和市场调研界面加载。当前选中的 `novels` 工作区没有已登记作品，未在现有数据中创建测试书稿，因此书稿编辑和默认展开助手未作交互验收。Release 包 SHA-256：`2a93d41f0253c3d891ce0557456c923d1289affdbe13e80f0d6393223f1fc2b0`。安装前 profile 配置备份：`~/.dsh/backups/writer-release-0.2.0-20261115-212121/`。

2026-11-17：Writer [v0.2.2](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.2) 已合并主线、发布并更新市场，安装到当前 WSL 的 `web` profile。修复切换会话后的保存、后台会话更新导致助手草稿丢失，以及工作区外软链接被误报为整体扫描失败。类型检查、构建、241 项测试、16 项文档和 3 项规范检查通过；隔离及日常 DSH 浏览器验证通过，插件两个组件正常运行。安装前后的 51 个历史、附件与凭据文件、其他直接依赖和用户补丁保持不变。备份与证据：`~/.dsh/backups/writer-release-0.2.2-20261117-140449/`。

2026-11-17：Writer [v0.2.3](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.3) 已合并 `main`、发布并更新市场，日常 `web` 从 `v0.2.1` 升级到该远程标签（`headless` 仍为 0.2.1），已合并的 `fix/writer-skip-unrecognized` 本地与远程分支删除。扫描写作项目时跳过不可读或缺少长/短篇标记的候选目录。类型检查、构建、242 项测试与 16 项文档检查通过；用户 `gptImageBaseUrl` 补丁与其他依赖保持不变。Release 包 SHA-256：`30d76416423413c77a2640b5f2adf3c3e58e685c396f5b23cd758e00f50aff41`；备份：`~/.dsh/backups/writer-release-0.2.3-20261117-220544/`。重启后浏览器确认工作台与 `novels` 工作区加载正常。

2026-11-19：Oh Story fork [v0.1.28](https://github.com/winterhuan/oh-story-dsh/releases/tag/v0.1.28) 已通过工作流发布，包名为 `@winterhuan/oh-story-dsh`；源码标签固定在已通过四项主线 CI 的提交，市场使用从公开 tarball 提取的 [dsh-v0.1.28](https://github.com/winterhuan/oh-story-dsh/tree/dsh-v0.1.28) 预构建 Git 包，替换旧 Writer 条目。271 项单元测试、类型检查、构建和三条宿主的打包浏览器验收通过；隔离 `DSH_HOME` 完成固定 Git 提交远程安装、真实 DSH 加载、13 个小说技能及客户端模块核验。发布包 SHA-256：`0b16963ac8150186c6838bce92707a19ad67baf97bee1f5bba2aad607483d742`。证据位于 `.artifacts/writer-replacement-m5dPwI/`。

2026-11-21：Oh Story fork [v0.1.31](https://github.com/winterhuan/oh-story-dsh/tree/v0.1.31) 改为源码仓库固定 Tag 安装，版本为 `@winterhuan/oh-story-dsh@0.1.31`；主线提交与标签均为 `bdbc0406f3e92b6ddfab9c39afd2d236bbc4f351`，市场固定相同提交的 `packages/dsh-plugin`。隔离 `release-check` profile 远程安装、配置回读、真实 DSH Web 启动和认证后 HTML 返回通过。WSL 日常 `writer` profile 已更新并重启 3086，配置回读、服务就绪和 Web HTML 检查通过；macOS profile 未更新。安装前配置备份位于 `~/.dsh/backups/writer-release-0.1.31-20261121-0928/`。
