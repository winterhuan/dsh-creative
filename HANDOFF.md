# dsh-creative 开发交接

最后更新：2026-12-20。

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

Study `0.5.45` 新增小学数学 v2 深化增强（错题一键生成重做／变式卷、6 类确定性 SVG 矢量数学图形引擎、知识目录与错题沉淀数学方法本、交互式竖式作答与 12 类确定性模板、前置概念依赖链溯源及纸面分题局部裁图）与小学语文 v1.2 扩展（年段适配、自动播报听写器、阅读短文题组与简答题、已核对行内注音切换、错字复听卷与写话成长集），并保留 `0.5.44` 的语文与数学基础能力，规格见[语文学习](plugins/dsh-study/docs/chinese-learning-spec.zh.md)与[数学学习](plugins/dsh-study/docs/math-learning-spec.zh.md)。课堂入口在当前浏览器新标签页打开，登录由用户负责，见[课堂打开发布记录](HANDOFF-changelog.md#study-browser-links)。保留历史作答指导的针对练习、本地跟读文字核对和近七天回顾，规格与验证见[学习反馈发布记录](HANDOFF-changelog.md#study-learning-feedback)。右侧学习工作台保留成长探险册：回顾真实作答、领取成长印记并解锁主题收藏，支持可选家庭约定；规格与验证见[成长奖励发布记录](HANDOFF-changelog.md#study-learning-rewards)。个人档案、针对练习、知识库互动学习与生成课程、已有互动课程均保留，见[学习档案发布记录](HANDOFF-changelog.md#study-learning-profile)。

Study 默认复用 DSH 本地 SenseVoice 生成音频分句草稿，WAV／MP3／M4A 使用主机 FFmpeg 解码；分句按停顿生成、须人工核对，只有显式外部模式才上传原音。发布及安装验证见[本地语音记录](HANDOFF-changelog.md#study-local-speech)。

Study 支持最近学习回看与听读草稿恢复、待核对的语音分句草稿、教材关联建议与错题分组练习，见[学习接续发布记录](HANDOFF-changelog.md#study-learning-continuity)。教具真实作答、逐句听辨与跟读音频提交，以及错题提示和同类题练习见[作答发布记录](HANDOFF-changelog.md#study-tutoring-answers)。在当前 DSH 会话用 OpenMAIC 学课文、听读英语和重做错题，见[对话辅导发布记录](HANDOFF-changelog.md#study-openmaic-tutoring)。关联课页的原页注音默认折叠。支持按课文收录示范音频、原音播放、变速与循环，生成本课时默认选入并随教材上传，详情见[音频发布记录](HANDOFF-changelog.md#study-lesson-audio)；以学科书架展示已收录错题，按需预览原题并支持多区域与完整原图查看；核对与课本关联分步完成，连续核对后进入收尾；提供空录入清理并阻止未核对候选被提前结束，课本可修正学科；让错题书架按需加载并复用已校验目录，离开标签后暂停刷新，数据库变化使读取缓存失效；将同次录入的试卷照片按顺序合并识别，跨页题保留全部来源，失败保留原图和候选、人工修改不被覆盖；让停用教材同时从课本书架和「我的课本」隐藏，选择保存在电脑工作区并随 Phone 同步，配对设备列表每 3 秒自动更新；修复知识库加载时重复解析处理记录，并补齐 B 版课本书架、错题书架与课本管理的布局、真实统计及校对进度；自动整理课页顺序并选择完整清晰照片，排除项保留原图且可恢复；支持配置 Jev 接口与密钥，保留齐页课本自动审核、独立视觉复核、有限次修正与确认；奖励贴和模糊手写可省略，印刷教材仍须完整，临时失败持久化重试；上传与解析请求一并持久化，电脑最多并发解析 3 页，解析与整本处理分开运行；导入会话集中到独立后台项目，课本与错题页复用原有会话页面查看；电脑知识库分为「课本书架 → 错题书架 → 课本管理」三个同级标签，按科目整理错题并关联课本；手机统一在课本管理配对。发布与保留校验见 [Study 发布记录](HANDOFF-changelog.md#study-mistake-notebooks)。Phone `0.1.14` 提供学科列表、两步核对、固定底部操作与原图预览，第一张照片保存后才创建录入，取消拍摄不留空记录，支持空录入清理；先传齐试卷照片再提交一次整卷识别，保留拍摄顺序；同步电脑下架状态并区分连接与传输提示；对同一证书和工作区重复配对复用设备身份，随上传提交固定解析请求，断线重试不重复解析，包含课本正文同步与误报断线修复，保留分科错题本、整卷与单题录入、人工确认及课本关联，沿用 `0.1.6` 签名；原笔记库 GitHub 自动续期功能保留。

8 个现役插件仓库包含 9 个源码包（`dsh-antfarm` 已废弃并移出子模块，不再维护）。Study `0.5.59`、Shadow Mind `0.2.6`、Project Default Mode `0.1.12`、Model Options `0.1.12`、Skill Viewer `0.1.12`、Media Desk `2.7.0-winter.24` 与 Superagent `0.1.4` 均已更新为 DSH `0.3.0-rc.2`（带上游参考的仓库指向 `dsh-v0.3.0-rc.2`）；`oh-story-dsh` fork 为 `0.1.34`（`@winterhuan/oh-story-dsh`），兼容范围包含 `>=0.3.0-rc.1 <0.3.1-0`。技能查看器的 Host 与 Client 在一个仓库共同维护，随一个组合包安装。安装者使用[插件市场](https://winterhuan.github.io/dsh-creative/index.json)或各子模块 README 中的固定 Git 安装地址；开发者在下面的子模块目录修改源码。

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
| [dsh-media-desk](plugins/dsh-media-desk/README.zh.md) | `src`、`client` | 子模块根目录（含预构建 `dist/client.js`） |
| [dsh-shadow-mind](plugins/dsh-shadow-mind/README.zh.md) | `src`（单包，包含审查运行时、命令与预设入口） | 子模块根目录（预构建固定 Git 发布包） |
| [dsh-superagent-prototype](plugins/dsh-superagent-prototype/README.md) | `src`、`prompts`、`docs` | 子模块根目录（研究原型，预构建固定 Git 发布包） |

```text
dsh-creative/
├── plugins/              8 个独立 DSH 插件仓库的 Git 子模块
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

每个插件子模块有自己的 `package.json`、锁文件和构建配置；带嵌套 `upstream/` 的插件维护各自的只读上游参考。父仓库的 pnpm workspace 不把子模块的包合并安装。Superagent fork 来自 `winterhuan/dsh-superagent-prototype`，保留原型的完整文档、提示词、Host／Client 源码与测试，便于对照其他插件的组合和开发方式；它仍是研究原型，通过市场发布并安装到独立 `superagent` profile。`.worktrees/market-site` 是本机保留的独立 Git 检出，属于 `winterhuan/dsh-creative` 的 `gh-pages` 分支，仅维护 `index.json` 和 `plugins.txt`，不是插件子模块；新克隆不会自动创建它。

[个人博客](sites/personal-blog/README.zh.md)独立于 DSH 插件，使用自己的依赖和锁文件；根目录的 `blog:dev`、`blog:build` 与 `blog:check` 调用其工具链。文章从明确指定的 Wiki 只读导出，网站构建使用已选稿快照。

[手机课本录入](phone/README.zh.md)在 `phone/` 子模块维护，对应 `winterhuan/dsh-student-phone`，使用独立 Gradle 工具链，不参与根目录的插件批量命令。课本资料 `phone/textbooks/`、验收材料 `phone/evidence/` 和本机 SDK 配置 `phone/local.properties` 保留在本地并由该子模块忽略，迁往其他机器时须另行备份。

### 开发与发布规则

1. 在目标子模块内修改源码、测试和配套文档。开始时核对该仓库的 remote、分支与未提交改动；新克隆的子模块可能处于 detached HEAD，开发前切换到工作分支。
2. 各插件独立安装依赖、构建和测试；父仓库批量命令依次调用各插件脚本，任何失败都会停止。技能查看器只编辑两个源码包，由构建生成 `plugin/`，不直接修改生成目录。
3. 先在子模块提交并推送改动，再在父仓库提交该子模块路径的指针更新。父仓库提交不会包含子模块内未提交的文件；其他机器应能从远程获取所记录的提交。不要在存在未保存改动时强制更新或重置子模块。
4. Study `0.5.64` 与项目默认模式 `0.1.12` 单独发布；Oh Story fork 保留自身发布流程和版本；其余原有仓库在统一升级时保持版本一致，核对包清单、锁文件、预构建安装内容和 Release。已发布标签不覆盖；市场插件仓库保留 `dsh-plugin` topic。先发布插件，再按[官方市场文档](https://deepseek-harness.github.io/deepseek-harness/guide/plugin-market)更新 `gh-pages` 索引中的版本、固定提交、安装路径和兼容声明；验证远程安装及详情页后更新日常 profile。

Media Desk fork 在 `winterhuan/dsh-media-desk` 维护，包名为 `@winterhuan/dsh-media-desk`，发布版本为 `2.7.0-winter.24`。双语使用指南随包提供；固定 Git 包包含浏览器产物，安装不运行构建。包的 `typecheck` 为 JavaScript 语法检查，JSX 由构建解析，不提供静态类型检查；开发和验证边界见[包说明](plugins/dsh-media-desk/README.zh.md)。

## 3. 与 DSH 的集成方式

插件组合包通过 `package.json` 中的 `dsh.bundle.patch` 激活，客户端通过 `dsh.client` 提供预构建脚本。技能查看器组合包随包包含 Client；不需要分别安装两个包。具体功能、Remote 与安装配置由[子系统索引](docs/subsystems/README.zh.md)和各插件 README 维护。

## 4. 开发命令与构建流程

使用 Node `24.22.3`（兼容 Node `^22.19.0 || >=24`）和 pnpm 11.7.0。在父仓库根目录初始化：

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

Antfarm（`@winterhuan/dsh-antfarm`）已于 2026-12-11 废弃并移出父仓库子模块与日常 `web` profile，不再维护；历史发布与迁移说明仍保留在 [HANDOFF-changelog.md](HANDOFF-changelog.md)。

跨平台检查与真实预览按 [Linux 验收流程](docs/developer/linux-acceptance.zh.md)执行；每次记录待验收提交、阶段退出码和浏览器证据。

## 5. 在 DSH 中安装、调试和移除

日常 profile 使用 GitHub 远程发布包。Oh Story `0.1.32` 的固定来源为 `github:winterhuan/oh-story-dsh#5c3d5823efc8a49a4666b4cb78e215b4e16b126e&path:/packages/dsh-plugin`。日常 `web` 安装 `@winterhuan/dsh-shadow-mind@0.2.4`，固定来源为 `github:winterhuan/dsh-shadow-mind#786c523fa74d9fddc4953b44956f61d6a8dd7793`。父仓库或子模块中的本地改动不会自动更新日常安装。通过「插件 → 发现」的市场索引或插件 README 中的固定 Git 地址更新，再重启服务并硬刷新浏览器。

<a id="independent-service-profiles"></a>

Windows、macOS、Linux 与 WSL 的统一入口为 `dsh-sre`，安装及原生控制器在 [ops/dsh-sre](ops/dsh-sre/README.zh.md) 维护。安装、更新和启停均针对所属 profile。

各平台统一使用 `web:3080`、`student:3082` 和 `superagent:3088`。Windows 日常运行 Web 和 Student，Superagent 按需启动。macOS 三个服务均经 LaunchAgent 登录自启。Windows 的 `~/.dsh/services/windows-config.json` 设置 `dailyProfiles: ["web", "student"]`，macOS 的 `~/.dsh/services/config.json` 设置 `dailyProfiles: ["web", "student", "superagent"]`，省略目标的状态和显式 `all` 操作各自日常组；Windows 博客独立使用 `dsh-blog`。Web 与 Student 使用 Student 页面配置的 `me` provider，凭据通过同一个 DSH home 解析。

各平台统一使用 `dsh-web` 管理创作服务。Story、Media、Writer 和 Antfarm 的独立入口已移除。Web 会话与工作区登记位于 `~/.dsh/profiles/web/data/`，原项目文件继续使用原路径。旧 systemd 用户服务和历史数据由远端自行清理。

各服务脚本均支持 `start`、`stop`、`restart` 和 `status`；登录启动尊重手动停止。更新后使用对应服务脚本重启，再硬刷新该端口的浏览器页面。

macOS 日常 Web 与 Student profile 已运行在 DSH `0.3.0-rc.1`（Node `24.22.3`），各自安装对应固定远程提交的 `0.3.0-rc.1` 兼容插件（升级前备份位于 `~/.dsh/backups/dsh-0.3.0-rc.1-upgrade-20261213-131956/`）。Web 默认 Standard，保留原 Story 的 `writer` 兼容模式以恢复旧会话；Student 默认学习模式。Web 合并了原全局、Story、Writer、Media 的会话和工作区登记，附件继续使用全局 `~/.dsh/attachments/`，书稿、Wiki 与学习档案沿用原项目路径。迁移备份和文件校验记录位于 `~/.dsh/backups/two-profiles-macos-20261126-225822/`。WSL 的 Story 仍使用独立 profile，配置、存储和备份见 [Story profile 迁移记录](HANDOFF-changelog.md#story-profile-wsl)。

macOS 日常 Student 安装 `@winterhuan/dsh-study@0.5.64`，固定至提交 `fe557d18a0c0d1695444309cd63276560761f8b4`（见[3D 互动教具与成长生态箱发布记录](#study-v0564)），由 Node `24.22.3` 运行，Jev 接口与密钥、OpenMAIC 授权在「插件 → 内置插件配置 → Study」填写。教材选页后，学习会话展示按教材编排的场景、台词、孩子的动作和作答反馈。用户确认完整要求后，插件上传所选正文和页图并提交制课。课程列表可打开原课堂、读取官方结果和媒体警告；「聊聊这课」与「讲讲这题」将上下文追加到输入框，用户发送后开始辅导。教学卡片、互动工具和幻灯片显示在回复下方。琪琪工作区保留已确认档案和四本教材，首次切换已清理旧学习记录与 Student 学习备份。换包保留原 preset、配置、凭据和记录路径，发布与保留校验见 [Study 发布记录](HANDOFF-changelog.md#study-mistake-notebooks)。管理网页保持 `127.0.0.1:3082`，同一进程通过 `textbooks.host: auto` 自动监听当前私有局域网 IPv4 的 `3082` 端口并广播 `_dsh-student._tcp` mDNS 服务（子网 SAN 证书 `~/.dsh/student-textbook-tls/cert-192.168.1.0-24-20261217.pem`）；配对、Markdown 校对与原图保存见 [Student 包说明](plugins/dsh-study/README.zh.md)。

Windows 日常 Student 使用 Study `0.5.51`，见[智能伙伴发布记录](#study-v0551)。本机尚未配置 `student-preview`。已有预览环境使用 `~/.dsh/profiles/student-preview/start-preview.sh`（3084），设置独立 `DSH_HOME`，会话副本位于该 profile 的 `data/`，学习记录副本位于 `runtime/student-records/`。预览数据不能链接到日常 profile，见[预览隔离问题记录](HANDOFF-problems.md#study-preview-isolation)。

WSL 日常 Antfarm 已更新至 `0.3.5`，使用固定 Git 发布包；运行库、人设工作区和工作流配置位于 `~/.dsh/profiles/antfarm/data/antfarm/`。迁移保留日常项目的原会话，记录见 [Antfarm profile 拆分](HANDOFF-changelog.md#antfarm-profile-migration)。

Superagent `0.1.3` 使用 `winterhuan/dsh-superagent-prototype` 的预构建固定 Git 发布包，并加入插件市场。业务库与 Ticket 工作目录保留在 `~/.dsh/state/superagent/`。远程安装、源码开发与更新见 [Superagent 安装说明](docs/user/superagent-installation.zh.md)。发布与数据备份见 [Superagent 发布记录](HANDOFF-changelog.md#superagent-git-market-release)。

macOS 日常 `superagent` profile 已接入 Media Desk 共用 skill，飞书创作工单可以保存成稿和媒体，并返回作品 ID、Notes 路径及接收回执。接入配置见 [Media Desk 技能](plugins/dsh-superagent-prototype/docs/006-deployment.zh.md#media-desk-技能)，本机验证见 [接入记录](HANDOFF-changelog.md#superagent-media-desk-integration)。

WSL 日常 `student` 从 `v0.2.6` 对应的固定 Git 提交安装 `@winterhuan/dsh-student`，以 Web 界面独立启动，默认使用 Student 学习模式。原生对话与工作区登记位于该 profile 的 `data/`；macOS 的琪琪学习档案位于 `/Users/winter/workspace/qiqiStudy/.study/`，本轮未更新 macOS 安装。左侧栏提供学习工作台，学习内容与原生辅导对话并排显示；旧版档案可浏览和预览打印，保存新数据前由家长在对话中确认迁移。`qiqiStudy` 已迁入格式 2，档案编辑与保存通过日常 Web 验证。工作台提供四个直接入口，窄窗口可切换学习内容和助手；家长档案底部的「作答记录资料（可选）」默认收起，可集中整理或按题核对，缺失事实保留未知。发布与备份见 [Student 旧档案显示修复](HANDOFF-changelog.md#student-legacy-display)，数据迁移见 [琪琪学习档案迁移](HANDOFF-changelog.md#student-full-migration)，服务拆分见 [Student 独立 profile](HANDOFF-changelog.md#student-profile-migration)。

macOS Web 从固定 Git 提交安装 Oh Story、Media Desk、Shadow Mind、Skill Viewer、Project Default Mode 与 Model Options（均含预构建产物）；Antfarm 已废弃移除。Media Desk 业务数据仍位于 `~/.dsh/media-desk/`，作品仍位于 `~/wiki/notes/`；需要 Host 的执行适配须显式指定 `--url http://127.0.0.1:3080 --login-log ~/.dsh/logs/dsh-web.log`。只读 CLI 的离线数据路径保持不变，技能首次发布见 [Media Desk skill 发布](HANDOFF-changelog.md#media-desk-skill-release)。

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

隔离验证可为每条 DSH 命令指定独立 `DSH_HOME`。首次打开浏览器前，将临时 profile 的 `workspace-controller.config.documentsDirectory` 指向临时目录，避免使用默认 Documents 工作区。UI 行为必须在真实 DSH 中验证，单元测试不能代替浏览器验收。

现有 Instabox 使用独立 `cloud-preview` profile；环境、登录入口、服务操作及 HTTPS 代理配置见[云端 DSH 预览参考](docs/user/cloud-dsh-preview.zh.md)。

本机日常 Web 由 `~/.dsh/bin/dsh-webctl` 管理；重启会轮换 token。launchd 不继承终端代理，`~/.dsh/.env` 按 [DSH 代理指南](upstream/docs/user/guide/network-proxy.zh.md)设置 HTTP 代理；「发现」详情需能访问 `raw.githubusercontent.com`。不要用裸 npm 包名的 `plugin-update` 覆盖 Git 安装。

## 6. 依赖策略

父仓库文档工具通过 `pnpm-workspace.yaml` 的 override 将 `micromark-util-types` 固定为 `2.0.3`，让 Markdown 解析器与 GFM 扩展共享同一份 `TokenTypeMap` 类型扩展；依赖安装使用根目录锁文件。插件子模块仍使用各自的依赖与锁文件。

DSH 依赖按插件逐包精确固定，不使用 `*` 或 `latest`。Study、Shadow Mind、Project Default Mode、Model Options、Skill Viewer、Media Desk 与 Superagent 当前使用 `0.3.0-rc.2`、上游标签 `dsh-v0.3.0-rc.2`、`@deepseek-ai/cordis ~4.2.0`、`cordis-plugin-{group,include,loader} ~1.2.0` 和 `@deepseek-ai/schemastery ~3.20.0`；Study 与 DSH `0.3.0-rc.2` 要求 Node `^24.22.3 || >=26.13.1`。Oh Story 的依赖继续按自身清单固定并扩展兼容 `>=0.3.0-rc.1 <0.3.1-0`。改版本时只迁移获准的插件，并同步核对对应依赖、锁文件、Typert 补丁和上游标签。

六个现役子模块分别保留自己的 Git 分支与改动。其 Host、Client、Typert 和 DSH 集成在各自子模块的 README 与验收记录中维护；更新日常 macOS 或 WSL profile 前，先完成独立 profile 验收并单独核对用户数据。

`dsh-superagent-prototype` 是研究参考例外，保留原型的独立工具链，包版本为 `0.1.4`，DSH 开发依赖、对等依赖及宿主版本均固定为 `0.3.0-rc.2`，不加入现役插件的版本统一。预构建发布包安装到独立 profile，本地开发仍可构建和链接；Host、面板与原有执行器的 Bash、文件读取及 transcript 已在 DSH `0.2.2-rc.1` 验证；真实模型执行需单独验证。本机兼容性修复备份与证据在 `~/.dsh/backups/superagent-host-compatibility-20261116-204446/`。

`oh-story-dsh` fork 保留上游的兼容范围和冻结锁文件，开发 DSH 依赖固定为 `0.2.2-rc.5`；不为匹配其他插件改写其 peerDependencies。

新使用 `ctx.remote.<命名空间>` 时，将提供它的 DSH 包加入该插件的 `devDependencies`，并添加 `import type {} from '<包>/remote'`。外部 Remote 仍需由客户端显式挂载。

## 7. 实际遇到的问题与解决方案

17 个迁移问题及原因保存在 [HANDOFF-problems.md](HANDOFF-problems.md)。原 monorepo 的完整构建说明、历史验证与迁移前布局保存在 [归档交接](archive/docs/monorepo/HANDOFF.md)，只用于历史核对；当前源码路径以第 2 节为准。

## 8. 从上游复制的文件及本地改动


构建、客户端测试辅助文件与客户端环境类型仅在各插件子模块维护。Study、Shadow Mind、Project Default Mode、Model Options 与 Skill Viewer 的拷贝基线均为 `dsh-v0.3.0-rc.2`。下表路径相对子模块根目录，记录 Study 的适配；`clientBundle()` 接收包目录，各插件的 tsdown 配置传入包根目录。`scripts/modules/src/assets.ts` 定义包资源媒体类型、导出名、修订号与浏览器引用路径，`scripts/modules/src/chunks.ts` 定义构建分块文件名。

| 子模块内文件 | 上游来源 | 本地改动 |
|---|---|---|
| `scripts/tsdown.client.ts` | `packages/client/tsdown.client.ts` | 内联 `optionalStringArray` 和 `stripClientSuffix`；`platform`、构建环境、实验包策略与隔离改为子模块内相对导入；`REPOSITORY_ROOT` 使用 `new URL('..', import.meta.url)` |
| `scripts/modules/src/assets.ts` | `packages/client/modules/src/assets.ts` | 无（上游模块源码） |
| `scripts/modules/src/chunks.ts` | `packages/client/modules/src/chunks.ts` | 无（上游模块源码） |
| `scripts/client-build-environment.ts` | `scripts/client-build-environment.ts` | 从 `CLIENT_ARTIFACT_PATTERNS` 删除 `apps/web/dist/**/*`；保留上游已有的插件资源模式 |
| `scripts/bundle-input-isolation.ts` | `scripts/bundle-input-isolation.ts` | 仅版本标注 |
| `scripts/experimental-package-policy.ts` | `scripts/experimental-package-policy.ts` | 同步 rc.2 的实验包清单，移除已转正的 Computer Use 等包，仅保留版本标注差异 |
| `scripts/platform.ts` | `packages/client/web/src/platform.ts` | 仅版本标注 |
| `scripts/vitest-shared.ts` | `vitest.shared.ts` | 仅版本标注 |
| `scripts/test-dom-environment.ts` | `scripts/test-dom-environment.ts` | 仅版本标注 |
| `types/client-build-environment/index.d.ts` | `scripts/types/client-build-environment/index.d.ts` | 仅版本标注 |

Study 在根目录构建单包；`patches/@deepseek-ai__dsh-typert-generator@0.3.0-rc.2.patch` 保留 npm 协议适配，并让生成器发现根包与 Host／Client 配置，仅将 `src` 识别为包内源码。补丁应用到构建依赖，不修改 `upstream/`。

Shadow Mind 使用同一 `dsh-v0.3.0-rc.2` 客户端构建基线，并维护本包的 `clientBundle(import.meta.dirname, [], { hostPhase: true })` 配置以生成 Host/Client 两张构建面。`ShadowMind` 本身继承 `TypertRemoteService` 并提供按 Session 授权的 `shadowMind/snapshot`，Client 通过生成的 `./remote` 描述挂载；bundle 只加载一次 Shadow Mind Host 服务。审查策略在 preset scope 安装只暴露只读工具的 `NativeToolRegistry`，执行限制继续通过 `ctx.tools.guard()`；工具清单读取使用 `ctx.tools.getAll(agent)`。插件记录 API 和 Session 构造由 `dsh-session-store`、`dsh-session-data` 提供，测试使用 `ArraySessionData` 与 `Session.fromData()`。Client 控件从 `@deepseek-ai/dsh-client-ui-primitives/client` 导入。它额外在 `vitest.config.ts` 内置标准装饰器预转换，以便测试 Typert Remote 源码；`lightningcss`、`react`、`zustand` 和 `immer` 是其 Client 构建所需的开发依赖。隔离 tarball profile 已通过类型检查、29 项测试、包检查、真实 DSH Host 启动和 Chrome 页面加载；发布后已更新日常 `web` 并完成服务、配置和页面健康检查。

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
| `scripts/verify-package-readme-summaries.ts`、`scripts/verify-package-readme-limitations.ts`、`scripts/verify-package-readme-model-experience.ts` | 包发现覆盖子模块根 `src` 与两层、三层包目录；Oh Story 保留自身 README 检查 |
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
- 父仓库没有 CI。浏览器验证仍由提交者在真实 DSH 中完成。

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

<a id="phone-v0118"></a>

2026-12-22，Student Phone [0.1.18](https://github.com/winterhuan/dsh-student-phone/releases/tag/v0.1.18)（`5a6748a`，`versionCode 19`）已合并至 `main` 并发布 APK（`student-phone-0.1.18.apk`，沿用官方调试签名 `8a686e24db476b6be80c47a0839cf353a692f4ab998db6d3194bd4d60d3492ad`，支持覆盖安装）：根治电脑局域网 DHCP IP 变化后的自动重连失败问题——修复 Android 14+ `NsdManager.ServiceInfoCallback.onServiceUpdated` 在首个增量回调过早注销的缺陷；新增多网卡同 `/24` 网段优先挑选（过滤 `169.254.x.x` 与虚拟隧道地址）；Android 13+ mDNS 显式绑定物理 Wi-Fi 网络；mDNS 不可达时自动回退基于严格 64 位 SHA-256 证书指纹与 SAN 校验的同 `/24` 子网并发 TLS 探活（邻近与低位 DHCP 地址优先），同时支持活跃 VPN 拦截局域网时回退物理 Wi-Fi 连接以及电脑证书更新时的明确「重新配对」提示。全量 86 项 JVM 单元测试（含真实本地 TLS Socket 证书校验用例）、`lintDebug`（0 错误）与 `compileDebugAndroidTestKotlin` 全部通过。

<a id="study-v0565"></a>

2026-12-22，Study [0.5.65](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.65)（`51ad169`）已合并至 `main` 并发布。落地 Issue #66 右侧学习工作台重构与 `MistakeStore.upload` 异步并发写加固：
- 右侧学习工作台采用纯状态机 `workbench-nav.ts` 拆分为学生模式 3 栏主导航（`今天`、`积累本`、`探险册`）与独立 `家长` 模式（保留 `parentReturnSnapshot` 返回栈），内置统一浮层栈、`CadenceStrip` 紧凑节奏条、跨页签 `LazyPracticeRunner` 草稿保护与切换确认，以及 `LearningRewards` WebGL 生命周期严格管控。
- 加固 `MistakeStore.upload` 在异步 `storePhoto` 后重新读取最新批次并复核终态守卫（`assertUploadAllowed`），修复并发删除或终态切换下的陈旧快照写回竞态；配套 `/mistake-sync-formal-verify` 与 `/textbook-pipeline-formal-verify` 形式化验证全部通过。
- Study 干净构建（`lib/client.js` 为 `1.48 MB`）、类型检查与 110 个测试文件 833 项测试全部通过；公开市场索引（`gh-pages` `f4edb5f`）与 macOS 日常 `student:3082` 已同步，升级前备份位于 `~/.dsh/backups/study-release-0.5.65-20261222-201051/`，换包后 `cordis.yml` 与 `cordis.patch.yml` 与备份逐字节一致，`dsh-sre restart student` 重启后监听 `127.0.0.1:3082` 且启动日志无异常，`ego-browser` 只读遍历 `今天 / 积累本 / 探险册 / 家长` 四视图均 0px 水平溢出、日常学习档案数据完整渲染。

<a id="study-v0564"></a>

2026-12-20，Study [0.5.64](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.64)（`fe557d1`）已合并至 `main` 并发布，完整落地三期 3D 互动教具与成长生态箱体系（规格见[3D 互动教具与成长生态箱规格](plugins/dsh-study/docs/interactive-3d-spec.zh.md)）：新增确定性 `study_3d_lab` 工具覆盖五类程序化 Three.js 引擎（`cube-net` 正方体展开折叠、`voxel-views` 三视图搭积木、`balance-scale` 3D 物理天平与简易方程、`volume-container` 体积铺块与等底等高圆锥倒水、`scene-diorama` 英语情境寻宝与语文古诗意象点亮），由 Host 从会话调用重建权威规格完成防泄底确定性判题并写入 `practice_attempts`，全量提供等价 2D 无障碍降级；新增共享 3D 渲染底座与双通道 `WebGLSlotManager`（全页活跃 WebGL 上下文 ≤ 2，卡片抢占自动捕获 PNG 静帧快照）；右侧 `LearningRewards` 升级为懒加载 3D 成长生态箱（3 套主题、12 件收藏、伴学角色入驻、8 槽位摆放持久化与 `revision` 乐观锁、三科地标快捷入口、亲子约定纪念旗帜及本机 PNG 快照捕获）；本地练习器 `PracticeRunner` 新增懒加载「5 分钟微探险」载具装配舞台与零 Three.js 的英语自然拼读音节轨、语文偏旁木块拼装工坊（默认折叠，展开诚实记为 `assisted`）；每周回顾小电影新增零虚构「本周成长生态箱」定格场景。

- Study 干净构建（`lib/client.js` 为 `1.47 MB`，Three.js 与 3D 场景均在独立懒加载分包）、类型检查与 109 个测试文件 827 项测试全部通过，父仓库 16 项文档检查与 3 项规范检查全部通过；三阶段隔离真实 DSH + `ego-browser` 端到端实测（含 390px 窄屏、WebGL 槽位抢占与 `webglcontextlost` 降级）及日常 `student:3082` 只读浏览器验收通过。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.64-20261220/`，换包后 `cordis.yml` 与 `cordis.patch.yml` 与备份逐字节一致，`dsh-sre restart student` 重启后监听 `127.0.0.1:3082`，启动日志无异常，日常学习数据与森林漫游 3D 生态箱及三科地标正常渲染。

<a id="study-v0563"></a>

2026-12-19，Study [0.5.63](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.63)（`ca558bf`，紧随 `0.5.62` 完成规范化收口）已合并至 `main` 并发布。新增 HyperFrames 兼容动画微课与本地 MP4 视频导出链路：新增 `study_explainer` 工具、`study-explainer` 去云端化技能与静态契约校验器（支持渐进 `fragments`、分支 `hotspots` 与分步旁白）、懒加载独立 chunk 播放器 `ExplainerCard`（复用 `StudentTts` 分步语音同步、时间轴拖拽、键盘控制、全屏展开、检验题 `window.openmaicSubmitAnswer` 回传、HTML 导出）；新增零依赖本地 MP4 渲染服务（Node 24 原生 WebSocket CDP 直连本机 Chrome/Chromium/Edge + FFmpeg H.264/AAC 混音并落盘至工作区 `.study/videos/`）及 Study 设置页环境自检面板；在错题书架新增「动画讲讲这题」、课本书架新增「动画微课」、近七天回顾新增零幻觉确定性模板「播放成长小电影」。

- Study 干净构建（`lib/client.js` 为 `1.44 MB`、`ExplainerCard` 独立懒加载 chunk `23.2 kB`）、类型检查与 101 个测试文件 729 项测试（含真实 Chrome CDP + FFmpeg H.264/AAC MP4 渲染集成测试）全部通过，父仓库 16 项文档检查与 3 项规范检查全部通过；日常 `student:3082` 真实浏览器只读验收通过，Study 设置页「动画微课与本地 MP4 导出」实测检出 Google Chrome 与 `/usr/local/bin/ffmpeg` 就绪。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.62-20261219/`，换包后 `cordis.yml` 与 `cordis.patch.yml` 与备份逐字节一致，`dsh-sre restart student` 重启后同时监听 `127.0.0.1:3082` 与 `192.168.1.3:3082`，启动日志无异常。

<a id="study-v0561"></a>

2026-12-19，Study [0.5.61](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.61)（`f7cea1f`）已合并至 `main` 并发布。新增三科节奏追踪（「数学 · 透」4 阶段变式吃透漏斗与一键数学变式卷、「英语 · 勤」近 7 天不断线打卡与 5 分钟磨耳朵保底、「语文 · 堆」阅读量统计与练习册 62 篇拓展短文汇总），并在知识库新增「课外阅读」标签页：内置整本实体书在读书架与《快乐读书吧》分级书单、支持 `.md`/`.txt` 多文件批量导入与多故事自动拆分的私家短文库、复用 `ChineseRubyText` 拼音显隐／朗读／划词入字词本的沉浸阅读器，以及 5 大体裁均衡分析与按年级分层的「聊书 2 分钟」。

- Study 干净构建（`lib/client.js` 为 `1.38 MB`、`reading-library` 独立懒加载 chunk）、类型检查与 97 个测试文件 717 项测试全部通过，父仓库 16 项文档检查与 3 项规范检查全部通过；隔离 `student-preview` 亮色／暗色双主题端到端验收与日常 `student:3082` 只读真实浏览器验收通过。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.61-20261219/`，换包后 `cordis.yml` 与 `cordis.patch.yml` 与备份逐字节一致，`dsh-sre restart student` 重启后同时监听 `127.0.0.1:3082` 与 `192.168.1.3:3082`，启动日志无异常。

<a id="study-v0560"></a>

2026-12-19，Study [0.5.60](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.60)（`b852f50`）已合并至 `main` 并发布。修复 `math-expr` 确定性判题对应用题完整算式与单位的误判：支持解析并逐段验算完整／连等算术等式及可选裸单位／括号单位（如 `68 - 30 = 38 页`、`68-30=38（页）`），同时拒绝算术不自洽、错单位、漏必填单位及非单位后缀；同步优化 `PracticeVariantPrefetcher` 变式生成提示，要求应用题在 `acceptedAnswers` 中同时列出纯数值和带单位形式。

- Study 干净构建、类型检查与 95 个测试文件 709 项测试全部通过，父仓库 16 项文档检查与 3 项规范检查全部通过；日常 `student:3082` 真实浏览器验收通过。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.60-20261219/`，换包后 `cordis.yml` 与 `cordis.patch.yml` 与备份逐字节一致，`dsh-sre restart student` 重启后同时监听 `127.0.0.1:3082` 与 `192.168.1.3:3082`，启动日志无异常。

<a id="study-v0559"></a>

2026-12-19，Study [0.5.59](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.59)（`720dd08`）已合并至 `main` 并发布。新增基于 Study 真实学习记录、错题本与配套练习册自动驱动的「每晚复盘 / 周末复盘 / 月末复盘」三阶周期复习计划（`1 天 → 7 天 → 30 天`巩固曲线与周期完成追踪）、零 LLM 一键生成语数英当期复习卷（`createCadencePaper`，直通「考试与测验」），并将知识库与复习计划拆分为独立按需懒加载 chunk（`lib/client.js` 降至 `1.34 MB`），同时缓存最近一次学习档案快照消除刷新闪白。

- Study 干净构建、类型检查与 95 个测试文件 708 项测试（含 `cadence.spec.ts`、`cadence.client.spec.tsx` 与客户端包体积检查）全部通过，父仓库 16 项文档检查与 3 项规范检查全部通过；隔离 `student-preview` 端到端实测与日常 `student:3082` 只读浏览器验收通过。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.59-20261219/`，换包后 `cordis.yml` 与 `cordis.patch.yml` 与备份逐字节一致，`dsh-sre restart student` 重启后同时监听 `127.0.0.1:3082` 与 `192.168.1.3:3082`，启动日志无异常。

<a id="study-v0558"></a>

2026-12-19，Study [0.5.58](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.58)（`bd2f3a8`）已合并至 `main` 并发布。配套练习册新增本地照片预检、查看成本计划后批量整理、Jev 视觉复核与裁定、双页跨拍拆分、手机补拍任务以及按页转写链路；同步重构知识库 UI（顶部学段胶囊导航栏、自适应三列课本书架与主/次按钮对齐、错题书架固定学科色侧栏与卡片列表、课本管理拆分为「课本 / 配套练习册」子标签并补充 5 格统计、可折叠批量工具、状态筛选胶囊与独立滚动目录）。

- Study 干净构建、类型检查与 93 个测试文件 702 项测试全部通过，父仓库 16 项文档检查与 3 项规范检查全部通过；隔离 `student-preview` 浅色／深色双主题与日常 `student:3082` 真实浏览器验收全部通过。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.58-20261219/`，换包后 `cordis.yml` 与 `cordis.patch.yml` 与备份逐字节一致，`dsh-sre restart student` 重启后同时监听 `127.0.0.1:3082` 与 `192.168.1.3:3082`，启动日志无异常。

<a id="study-v0557"></a>

2026-12-17，Study [0.5.57](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.57)（`57cec2d`）与 Phone [0.1.16](https://github.com/winterhuan/dsh-student-phone/releases/tag/v0.1.16)（`e46a718`）同步发布，彻底解决路由器无法固定 DHCP 时的局域网换 IP 问题：Study 通过系统 mDNS 广播 `_dsh-student._tcp`（仅暴露协议版本与证书指纹前缀）并定期巡检网卡自动热重绑 HTTPS 监听；Phone 在连不上旧 IP 时自动用 `NsdManager` 发现匹配同一证书指纹的新 IP，继续走原有 TLS Pin 与设备 Token 校验并静默更新本地连接地址，换 IP 免扫码、不新增设备记录；`phone/scripts/prepare-mac.mjs` 同步支持 `auto` 与 `/24` 子网 SAN 证书。

- Study 干净构建、类型检查与 `workbooks-phone.spec.ts`、`textbook-queue.spec.ts` 13 项测试通过；Phone 72 项 JVM 单元测试、Android Debug 构建与 lint 全部通过，沿用前版官方调试签名（证书 SHA-256 `8a686e24db476b6be80c47a0839cf353a692f4ab998db6d3194bd4d60d3492ad`），APK 文件 SHA-256 为 `fdbef63045351af47569a05b70eaed0213b3c792b585f180cde32e69ad53b9b4`（未连接实体手机真机实测）。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.57-20261217/`，为本机签发覆盖 `192.168.1.2–192.168.1.254` 的 SAN 证书 `~/.dsh/student-textbook-tls/cert-192.168.1.0-24-20261217.pem`（有效期至 `2029-03-21`）并将 `cordis.patch.yml` 中 `student.textbooks.host` 改为 `auto`。重启后实测同时监听 `127.0.0.1:3082` 与 `192.168.1.3:3082`，`dns-sd` 已正确广播 `dsh-student-edefca100f5c._dsh-student._tcp.local.`（`v=1 pin=edefca100f5c0392`）。

<a id="study-v0556"></a>

2026-12-17，Study [0.5.56](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.56) 已合并至 `main`（`6511bd7`）。`StudentTextbooks` 局域网 HTTPS 监听与 `student` 主插件启动解耦：当 `textbooks.host` 因 DHCP 租约变化不在本机网卡上时，优先回退到 TLS 证书 SAN 覆盖的当前私有局域网 IPv4（同时支持 `textbooks.host: "auto"`）；若均不匹配，仅停用手机监听并记录告警，不阻断本地学习工作台与辅导功能激活，点击手机配对时返回明确的当前 IP 差异提示。

- Study 干净构建、类型检查与 `workbooks-phone.spec.ts`、`textbook-queue.spec.ts` 12 项测试通过，父仓库 16 项文档检查与 3 项规范检查全部通过。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.56-20261217/`，`cordis.yml` 未变且 `dsh-sre restart student` 重启后 `student` 插件正常激活、无激活失败告警，`127.0.0.1:3082` 正常运行。

<a id="study-v0555"></a>

2026-12-17，Study [0.5.55](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.55) 已合并至 `main`（`58ac5e9`）。即时练习改为仅提交来源身份与学习者作答，由 Host 依据当前材料或同会话内已成功的 `study_practice_pack` 结果重建题目、确定性判题规则与作用域内的 `conceptId`/`targetId` 后落盘，并在重读来源前返回相同请求的已存回执；分组错题同类变式请求绑定精确 `mistakeId` 与 `revision`，待重试期间锁定变式操作并展示错误；OpenMAIC 幻灯片经 DOMPurify、内联样式、媒体/图案 URL 与渐变色过滤，Widget 文档改由 `DOMParser` 保留 `<html>`/`<body>` 属性与 `<head>` 样式并在脚本前注入 CSP；`PracticeVariantPrefetcher` 改为多等待者取消安全、元组缓存键与静止销毁；工作台积累本面板改为按需懒加载。

- Study 干净全量构建、类型检查与 92 个测试文件 688 项测试全部通过，父仓库 16 项文档检查与 3 项规范检查全部通过。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.55-20261217/`，`cordis.yml` 未变且 `dsh-sre restart student` 重启后 `127.0.0.1:3082` 已运行。本次重启时本机局域网 IP 已由 `192.168.1.5` 变为 `192.168.1.3`，导致配置中的 `student.textbooks`（绑定 `192.168.1.5`）未激活，未擅自修改用户 TLS 证书或 `cordis.patch.yml`。

<a id="study-v0554"></a>

2026-12-16，Study [0.5.54](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.54) 已合并至 `main`（`97c6ed0`）。[极速响应学习链路](plugins/dsh-study/docs/responsive-learning-spec.zh.md)按三层分流优化等待体验：`answerTutoring` 内联允许的 `concepts`/`targets` 实现单步 `study_learning_feedback`、系统提示精简内置核心教学契约免首轮双 Skill 空跑、纯文本课文按需附图；新增零等待本地 `PracticeRunner` 与 `practice_attempts` 直写存储，覆盖听读、朗读背诵、词本／方法本与错题首轮重做并汇入学习档案「即时练习」及成长探险册；新增可选热生效 `fastModel` 路由、错题后台变式题预取以及多步原生 `study_practice_pack` 卡片；同时修复客户端同名共享 chunk 命名及 `require.async` 重写。

- Study 类型检查、构建及 86 个测试文件 665 项测试全部通过，父仓库 16 项文档检查与 3 项规范检查全部通过；隔离 DSH 浏览器验收实测本地错题重做、0ms 提示、秒判与听读均无模型等待，学习档案「即时练习」与快模型热生效配置正常。
- 公开市场索引与 macOS 日常 `student:3082` 已同步；升级前备份位于 `~/.dsh/backups/study-release-0.5.54-20261216/`，`cordis.yml` 未变且 `dsh-sre restart student` 重启后 `127.0.0.1:3082` 正常运行。

<a id="study-v0553"></a>

2026-12-16，Study [0.5.53](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.53)（`af1ffc9`）与 Phone [0.1.15](https://github.com/winterhuan/dsh-student-phone/releases/tag/v0.1.15)（`01c831a`）同步发布。Study 为已配对 Phone 开放 `/student/textbooks/v1/workbooks/*` HTTPS 接口（`list`/`create`/`upload`/`append`）；Phone 新增「一课一练」拍照录入、离线上传队列、页码修改与补拍／答案页回传，并随包包含纸质试卷拍照回传（`3006d17`），Room 数据库平滑迁移至 v5。

- Study 类型检查、构建及 84 个测试文件 655 项测试（含真实 HTTPS 练习册接口集成测试）全部通过；市场索引与 macOS 日常 `student:3082` 已同步，升级前备份位于 `~/.dsh/backups/study-release-0.5.53-20261216/`，`cordis.yml`/`cordis.patch.yml` 未变且服务正常重启。
- Phone 70 项 JVM 单元测试、Android Debug 构建与 lint 全部通过；APK 沿用前版官方调试签名（证书 SHA-256 `8a686e24db476b6be80c47a0839cf353a692f4ab998db6d3194bd4d60d3492ad`），文件 SHA-256 为 `c105b745618525c8df6b3f7b87531ba5f8d3d1bfa892e54a33b15f2715dde7a3`；未连接实体手机实测。

<a id="study-v0552"></a>

2026-12-16，Study [0.5.52](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.52) 已合并至 `main`（`59aec2f`）。[配套练习册（一课一练）](plugins/dsh-study/docs/workbooks-spec.zh.md)支持按已审核课本管理练习册、批量导入照片并按需视觉转写、半页旧作业核对与空白题续做、在线草稿持久保存、历次作答与重做、错题自动收录并关联课本目录，以及汇入学习档案。公开市场和 macOS 日常 `student:3082` 已同步。

- Study 类型检查和构建通过，83 个测试文件中 654 项全部通过，父仓库 16 项文档检查与 3 项规范检查全部通过；隔离真实 DSH 客户端已完成全流程浏览器验收。
- 升级前备份位于 `~/.dsh/backups/study-release-0.5.52-20261216/`。换包后 `cordis.yml` 与 `cordis.patch.yml` 与备份逐字节一致，`dsh-sre restart student` 重启后 `127.0.0.1:3082` 正常运行且启动日志无错误。

<a id="study-v0551"></a>

2026-12-15，Study [0.5.51](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.51) 已合并至 `main`（`96591cc`）。[智能伙伴](plugins/dsh-study/docs/learning-companion-spec.zh.md)支持自动停靠、按会话续学和主动请求第一步提示。公开市场和 Windows 日常 `student:3082` 已同步。

- Study 类型检查和构建通过，82 个测试文件中 650 项通过、1 项跳过。独立与日常安装各有 451 个运行文件与发布提交一致，客户端详情页显示两个组件均在运行。
- 备份位于 `~/.dsh/backups/study-release-0.5.51-20261215-2055/`。换包后、重启前核对 6 个会话文件、3 个 SQLite 相关文件及两个 Cordis 配置文件，均与备份一致。重启并硬刷新后，学习工作台显示智能伙伴。

<a id="study-v0549"></a>

2026-12-15：Study [0.5.49](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.49) 已合并至 `main`（`369f57e`），市场与 Windows 日常 `student:3082` 已同步。重新打开线上作答时可恢复已查看的提示。浏览器按工作区和作答编号保存草稿，记录修订不匹配时丢弃旧草稿。听读整段提交回执与逐句进度分开保存，听写题按所选积累本来源关联知识点。

- 类型检查、构建、文档与规范检查通过，81 个测试文件中 645 项通过、1 项跳过。首次启动时 DeepSeek 模型目录请求超时，服务回退到内置目录，随后 HTTP 就绪。真实客户端硬刷新后学习工作台与考试入口加载正常。日常档案未写入模拟作答，恢复行为由自动化测试覆盖。
- 升级前备份位于 `~/.dsh/backups/study-release-0.5.49-20261215-0859/`。6 个会话数据文件、3 个 SQLite 文件及 `cordis.yml`、`cordis.patch.yml` 的 SHA-256 均与备份一致。

WSL 当前全局 DSH 为 `0.2.2-rc.5`，9 个插件的发布与日常服务验收见[rc.5 升级记录](HANDOFF-changelog.md#dsh-rc5-all-plugins)。Study、Shadow Mind、Project Default Mode 与 Model Options 的 alpha4 开发迁移尚未更改日常服务。历次发布、远程安装与环境变更见 [HANDOFF-changelog.md](HANDOFF-changelog.md)。记录中的 `~/dsh-plugins` 是历史位置；其发布材料与旧仓库副本已移至 `~/.dsh/backups/submodule-migration-20261107-220104/publication-workspace/`，原 monorepo 源码在同级 `monorepo-working-copy/`，另有源码压缩包和迁移前 Git diff。市场检出现位于 `.worktrees/market-site/`。

2026-11-15：Student [v0.2.3](https://github.com/winterhuan/dsh-student/releases/tag/v0.2.3) 已更新市场及日常三个 profile，Web 重启与浏览器验收通过；57 条作答和 83 个学习文件字节保持不变，其他直接依赖与用户补丁保留。类型检查、构建、277 项测试与规范检查通过。备份及证据：`~/.dsh/backups/student-record-notice-20261115-ngRFT8/`。

2026-11-15：Student [v0.2.4](https://github.com/winterhuan/dsh-student/releases/tag/v0.2.4) 已发布、更新市场并从远程标签安装到独立 `student` 服务；3084 重启与硬刷新验收通过。类型检查、构建、280 项测试和规范检查通过；文档检查 15/16 项通过，剩余为既有提案的失效链接。配置及 83 个学习文件逐字节保留。备份与证据：`~/.dsh/backups/student-release-0.2.4-20261115-180234/`。

2026-11-15：Writer [v0.2.0](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.0) 发布小说创作工作台，市场索引固定到提交 `97958677a4aca0b7afbd4bd269e795539180cf74`；`web` 与 `headless` 均从远程标签安装，Web 重启。类型检查、构建、225 项测试、16 项文档检查和 3 项规范检查通过；浏览器确认工作台、作品登记、分析资料和市场调研界面加载。当前选中的 `novels` 工作区没有已登记作品，未在现有数据中创建测试书稿，因此书稿编辑和默认展开助手未作交互验收。Release 包 SHA-256：`2a93d41f0253c3d891ce0557456c923d1289affdbe13e80f0d6393223f1fc2b0`。安装前 profile 配置备份：`~/.dsh/backups/writer-release-0.2.0-20261115-212121/`。

2026-11-17：Writer [v0.2.2](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.2) 已合并主线、发布并更新市场，安装到当前 WSL 的 `web` profile。修复切换会话后的保存、后台会话更新导致助手草稿丢失，以及工作区外软链接被误报为整体扫描失败。类型检查、构建、241 项测试、16 项文档和 3 项规范检查通过；隔离及日常 DSH 浏览器验证通过，插件两个组件正常运行。安装前后的 51 个历史、附件与凭据文件、其他直接依赖和用户补丁保持不变。备份与证据：`~/.dsh/backups/writer-release-0.2.2-20261117-140449/`。

2026-11-17：Writer [v0.2.3](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.3) 已合并 `main`、发布并更新市场，日常 `web` 从 `v0.2.1` 升级到该远程标签（`headless` 仍为 0.2.1），已合并的 `fix/writer-skip-unrecognized` 本地与远程分支删除。扫描写作项目时跳过不可读或缺少长/短篇标记的候选目录。类型检查、构建、242 项测试与 16 项文档检查通过；用户 `gptImageBaseUrl` 补丁与其他依赖保持不变。Release 包 SHA-256：`30d76416423413c77a2640b5f2adf3c3e58e685c396f5b23cd758e00f50aff41`；备份：`~/.dsh/backups/writer-release-0.2.3-20261117-220544/`。重启后浏览器确认工作台与 `novels` 工作区加载正常。

2026-11-19：Oh Story fork [v0.1.28](https://github.com/winterhuan/oh-story-dsh/releases/tag/v0.1.28) 已通过工作流发布，包名为 `@winterhuan/oh-story-dsh`；源码标签固定在已通过四项主线 CI 的提交，市场使用从公开 tarball 提取的 [dsh-v0.1.28](https://github.com/winterhuan/oh-story-dsh/tree/dsh-v0.1.28) 预构建 Git 包，替换旧 Writer 条目。271 项单元测试、类型检查、构建和三条宿主的打包浏览器验收通过；隔离 `DSH_HOME` 完成固定 Git 提交远程安装、真实 DSH 加载、13 个小说技能及客户端模块核验。发布包 SHA-256：`0b16963ac8150186c6838bce92707a19ad67baf97bee1f5bba2aad607483d742`。证据位于 `.artifacts/writer-replacement-m5dPwI/`。

2026-11-21：Oh Story fork [v0.1.31](https://github.com/winterhuan/oh-story-dsh/tree/v0.1.31) 改为源码仓库固定 Tag 安装，版本为 `@winterhuan/oh-story-dsh@0.1.31`；主线提交与标签均为 `bdbc0406f3e92b6ddfab9c39afd2d236bbc4f351`，市场固定相同提交的 `packages/dsh-plugin`。隔离 `release-check` profile 远程安装、配置回读、真实 DSH Web 启动和认证后 HTML 返回通过。WSL 日常 `writer` profile 已更新并重启 3086，配置回读、服务就绪和 Web HTML 检查通过；macOS profile 未更新。安装前配置备份位于 `~/.dsh/backups/writer-release-0.1.31-20261121-0928/`。
