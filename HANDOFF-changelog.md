# dsh-creative 本机环境变更记录

当前配置见[HANDOFF.md](HANDOFF.md)。

2026年9–10月见[历史日志](archive/docs/HANDOFF-changelog-2026-09-10.md)，11月6—7日见[月初日志](archive/docs/HANDOFF-changelog-2026-11-06-07.md)。

## 2026-12-15 DSH 0.3.0-rc.2

市场新增[八个插件版本](HANDOFF.md#1-现状速览)。

<a id="study-v0540-node-upgrade"></a>

## Student

2026-12-15：Study [0.5.49](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.49)已发布并更新市场，作答恢复与日常安装见[Windows验收记录](HANDOFF.md#study-v0549)。

2026-12-13：Study [0.5.45](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.45)已发布、更新市场并装入日常Student（`127.0.0.1:3082`返回`401`，`qiqiStudy` 4,826文件保留）；新增数学v2（错题重做/变式卷、6类SVG矢量图、知识目录与错题沉淀方法本、交互竖式与12类模板、前置链溯源、分题裁图）与语文v1.2（年段适配、听写播报器、短文题组与简答、注音切换、错字复听卷、写话成长集）；611项测试、文档卫生与隔离浏览器验收全通。同日稍早发布[0.5.44](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.44)完成语文v1/v1.1与数学v1/v1.1/v1.2落地（证据：`output/chinese-e2e-verify/`）。

2026-12-12：Study [0.5.43](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.43)已发布、更新市场并装入日常Student（`23876a8`）；修复核验入口、答案与评分标准展示和新建确认；补全市场旧版0.5.40提交地址，恢复索引读取。类型检查、构建、11项相关测试通过；隔离与日常浏览器验收通过，358个运行文件匹配提交，4223个学习文件、80张表及3份配置保留。证据与备份：`output/study-release-0.5.43/`。

2026-12-12：Study [0.5.42](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.42)已发布、更新市场并装入日常Student（`3855c85`，Node`24.22.3`，返回`401`）；完成复核补修、安全与并发加固、受保护Jev账本与异步I/O，562项测试与构建通过（未做浏览器验收），数据与补丁保留。同日稍早发布[0.5.40](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.40)/[0.5.41](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.41)并统一macOS启动器为Node`24.22.3`。同日完成[预览隔离与考试验收](HANDOFF-problems.md#study-preview-isolation)。

<a id="study-browser-links"></a>

## Study 普通浏览器课堂入口

2026-12-10：已发布并远程安装 [Study 0.5.39](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.39)。课堂改为当前浏览器普通标签页，用户负责登录和账号一致性；类型检查、构建、测试、浏览器验收与数据保留校验通过。备份及证据：`output/study-release-0.5.39/`。

<a id="study-learning-feedback"></a>

## Study 学习反馈与周回顾

2026-12-10：Study [0.5.38](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.38) 已发布并远程安装至日常 Student，提供[历史指导练习、跟读自查和周回顾](plugins/dsh-study/docs/learning-feedback-spec.zh.md)。类型检查、构建、360 项插件测试及文档、规范检查通过；隔离浏览器与本地英文语音验收通过，真实儿童语音准确度和教学效果未验证。远程与本地运行文件匹配发布版本，原有学习数据和配置保留。检查修复见 [HANDOFF](HANDOFF.md#6-依赖策略)；完整校验与备份：`output/study-release-0.5.38/`。

<a id="study-learning-rewards"></a>

## Study 成长探险册

2026-12-10：Study [0.5.37](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.37) 已发布、更新市场并远程安装到 macOS 日常 Student。成长印记、三种主题收藏与可选家庭约定见[规格](plugins/dsh-study/docs/learning-rewards-spec.zh.md)。类型检查、构建、347 项全套测试及最终 28 项相关回归、文档与规范检查通过。隔离 DSH 验证作答回顾与领取、解锁、家庭约定、来源回看和重启恢复；远程与日常安装的 273 个运行文件匹配发布提交，Release 下载校验通过。日常浏览器确认成长探险册、个人档案、两门已有课程及两种选学入口；4,224 个学习文件、66 张原有表、3 份配置及其他依赖保留。未验证真实付费制课与教学效果。备份与证据：`output/study-release-0.5.37/`，功能验收见 `output/study-rewards/`。

<a id="study-learning-profile"></a>

## Study 学习工作台与个人档案

2026-12-10：Study [0.5.36](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.36) 已发布、更新市场并远程安装到 macOS 日常 Student。学习工作台、个人档案与两种选学入口见[规格](plugins/dsh-study/docs/learning-profile-spec.zh.md)。类型检查、构建、329 项全套测试及 5 项资源测试、文档与规范检查通过。隔离 DSH 验证模拟作答和重启恢复；远程与日常运行文件匹配发布提交，下载校验通过。日常重启后浏览器确认原课程、档案和选学入口加载；4,224 个学习文件、64 张原有表、3 份配置及其他依赖保留。未验证真实付费制课与教学效果。备份与证据：`output/study-release-0.5.36/`。

<a id="study-local-speech"></a>

2026-12-09：Study 0.5.35 发布本地语音分句，已更新市场与日常 Student；验证与数据保留见[发布记录](archive/docs/HANDOFF-changelog-2026-12-09.md#study-local-speech)。

<a id="study-learning-continuity"></a>

2026-12-09：Study 0.5.34 发布最近学习回看、听读草稿恢复与分组练习，已更新市场与日常 Student；验证与数据保留见[发布记录](archive/docs/HANDOFF-changelog-2026-12-09.md#study-learning-continuity)。

<a id="study-tutoring-answers"></a>

2026-12-09：Study 0.5.33 发布教具作答、逐句听读与错题辅导，已更新市场与日常 Student；验证与数据保留见[发布记录](archive/docs/HANDOFF-changelog-2026-12-09.md#study-tutoring-answers)。

<a id="study-openmaic-tutoring"></a>

2026-12-09：Study 0.5.32 发布当前会话的 OpenMAIC 辅导，已更新市场与日常 Student；验证与数据保留见[发布记录](archive/docs/HANDOFF-changelog-2026-12-09.md#study-openmaic-tutoring)。

<a id="study-linked-pronunciation"></a>

2026-12-09：Study 0.5.31 发布原页注音默认折叠，已更新市场与日常 Student；验证与数据保留见[发布记录](archive/docs/HANDOFF-changelog-2026-12-09.md#study-linked-pronunciation)。

<a id="study-conversation-learning"></a>

2026-12-09：Study 0.5.30 发布当前会话学习、独立重答与逐句听读，已更新市场与日常 Student；验证与数据保留见[发布记录](archive/docs/HANDOFF-changelog-2026-12-09.md#study-conversation-learning)。

<a id="study-lesson-audio"></a>

2026-12-08：Study 0.5.29 发布课文示范音频，已更新市场与日常 Student；七份原音关联、播放及数据保留见[记录](archive/docs/HANDOFF-changelog-2026-12-08.md#study-lesson-audio)。

<a id="study-mistake-notebooks"></a>

2026-12-08：Study 0.5.28 与 Phone 0.1.14 发布学科错题书架、两步核对和空录入清理；发布、签名与数据保留见[记录](archive/docs/HANDOFF-changelog-2026-12-08.md#study-mistake-notebooks)。

<a id="study-knowledge-load"></a>

2026-12-08：Study 0.5.27 修复知识库加载时重复扫描，已发布并更新日常 Student；性能与数据保留见[记录](archive/docs/HANDOFF-changelog-2026-12-08.md#study-knowledge-load)。

<a id="study-knowledge-complete"></a>

2026-12-07：Study 0.5.22 与 Phone 0.1.11 已发布并更新日常安装，书架、配对与数据保留验收见[记录](archive/docs/HANDOFF-changelog-2026-12-07.md#study-knowledge-complete)。

<a id="study-knowledge-performance"></a>

2026-12-07：Study 0.5.21 修复目录枚举的重复解析并完善书架，发布、性能测量与数据保留见[记录](archive/docs/HANDOFF-changelog-2026-12-07.md#study-knowledge-performance)。

<a id="study-photo-organization"></a>

2026-12-06：Study 0.5.20 发布自动选页整理，验收与数据保留见[记录](archive/docs/HANDOFF-changelog-2026-12-06.md#study-photo-organization)。

<a id="study-jev-settings"></a>

2026-12-06：Study 0.5.19 发布 Jev Base URL 与 API Key 配置，已更新市场和 macOS 日常 Student；验证与数据保留见[记录](archive/docs/HANDOFF-changelog-2026-12-06.md#study-jev-settings)。

2026-12-06：Study 0.5.17 对正文退回项进行独立视觉复核，保留原始分数和原图证据；发布与数据保留见[记录](archive/docs/HANDOFF-changelog-2026-12-06.md#study-independent-review)。

2026-12-05：Study 0.5.8 将导入会话集中到独立后台项目，保留原有会话页查看记录，并分离课页解析与整本处理队列。发布与日常数据保留见[记录](archive/docs/HANDOFF-changelog-2026-12-05.md#study-background-imports)。

<a id="study-auto-parsing"></a>

2026-12-05：Study 0.5.7 将上传与解析请求一起保存，最多并发 3 页，并提供课本和错题识别会话；Phone 0.1.10 支持稳定请求和断线恢复。发布、升级保留与英语课本补排见[记录](archive/docs/HANDOFF-changelog-2026-12-05.md#study-auto-parsing)。

2026-12-05：Phone 0.1.9 修复课本正文同步和误报断线，沿用原签名发布。验证与覆盖升级保留结果见[记录](archive/docs/HANDOFF-changelog-2026-12-05.md#phone-textbook-sync)。

<a id="study-subject-notebooks"></a>

2026-12-05：Study 0.5.6 将手机配对统一到课本管理，Phone 0.1.8 同步更新提示。发布、覆盖升级和数据保留校验见[记录](archive/docs/HANDOFF-changelog-2026-12-05.md#study-unified-pairing)。

2026-12-05：Study 0.5.5 已发布并更新 macOS 日常 Student，知识库分为课本书架、错题书架、课本管理。错题录入、课本关联、Phone 发布与数据保留校验见[记录](archive/docs/HANDOFF-changelog-2026-12-05.md#study-subject-notebooks)。

<a id="study-conversation-tutoring"></a>

2026-12-05：Study 0.5.3 发布对话辅导入口与回复教学卡片，验收和数据保留见[记录](archive/docs/HANDOFF-changelog-2026-12-05.md#study-conversation-tutoring)。

<a id="study-requirement-review"></a>

2026-12-04：Study 0.5.2 发布制课要求确认与媒体警告，日常 Student 升级与数据校验见[记录](archive/docs/HANDOFF-changelog-2026-12-04.md#study-requirement-review)。

<a id="study-engaging-courses"></a>

2026-12-04：Study 0.5.1 发布按教材与学段设计活动的制课指引，验收与模型采样范围见[记录](archive/docs/HANDOFF-changelog-2026-12-04.md#study-engaging-courses)。

<a id="student-interactive-courses"></a>

<a id="study-openmaic-fork"></a>

2026-12-04：Study `0.5.0` 已发布、更新市场并替换 macOS 日常 Student，数据与配置校验一致。验证与历史版本见[发布记录](archive/docs/HANDOFF-changelog-2026-12-04.md#study-openmaic-fork)。

<a id="student-textbook-management"></a>

2026-12-03：Student 0.2.20 更新日常课本管理入口，见[记录](archive/docs/HANDOFF-changelog-2026-12.md#student-textbook-management)。

<a id="student-library-import"></a>

2026-12-03：Student 0.2.19 恢复已确认档案和两本课本，见[记录](archive/docs/HANDOFF-changelog-2026-12.md#student-library-import)。

<a id="student-sqlite-v2"></a>

2026-12-03：Student 0.2.17 安装关系型学习库，见[记录](archive/docs/HANDOFF-changelog-2026-12.md#student-sqlite-v2)。

<a id="student-record-refresh"></a>

2026-12-01：Student 0.2.16 修复记录刷新并发布，见[记录](archive/docs/HANDOFF-changelog-2026-12.md#student-record-refresh)。

<a id="student-knowledge-library"></a>

2026-11-29：[Student v0.2.13](https://github.com/winterhuan/dsh-student/releases/tag/v0.2.13) 已合并主线、发布并更新市场与日常3082。知识库浏览通过，学习文件保留；适配变化的局域网IP并更新证书，手机须重新配对。完整验收与回退记录：`~/.dsh/backups/student-release-0.2.13-20261129-eWoMo0/`。

<a id="student-textbook-import"></a>

2026-11-28：Student [v0.2.12](https://github.com/winterhuan/dsh-student/releases/tag/v0.2.12) 已发布并更新市场。macOS 日常 `student:3082` 从固定远程提交安装，启用局域网课本录入；配置与144个学习文件保留，隔离安装及浏览器验收通过。实体手机与真实教材识别准确性未验证。备份、检查记录及回退说明：`~/.dsh/backups/student-release-0.2.12-20261128-mNIs31/`。

<a id="dsh-rc5-all-plugins"></a>

2026-11-25：WSL 全局 DSH 升至 `0.2.2-rc.5`，9 个插件新增固定发布标签并更新市场。`web`、`story`、`superagent`、`antfarm`、`student`、`media` 均从远程固定提交安装、重启并通过浏览器组件检查，profile 补丁与其他依赖保留；macOS 未更新。修复 Antfarm／Shadow Mind 的子会话激活接口、技能查看器声明文件打包与原生测试的多帧日志读取。类型检查、构建、插件测试、父仓库测试、文档与规范检查通过；Oh Story 合并提交通过 Linux、macOS、Windows CI 及三条宿主浏览器检查。Media Desk 完整测试的两个超时用例分别重跑通过。Superagent 仍需选择 GitHub 仓库，未执行真实模型或付费媒体验收。备份与证据：`~/.dsh/backups/all-plugins-rc5-20261125-134131/`。

<a id="story-profile-wsl"></a>

2026-11-25：WSL 将 Oh Story `0.1.31` 整体迁至 `story:3081` 并启用登录启动，旧 `writer:3086` 停用并禁用登录启动。143 个数据文件完整保留，176 个书稿文件不变；历史会话仅更新缓存并追加恢复日志。合成配置、认证页面、四工作台入口、历史会话及四种启停组合验证通过，未调用模型或付费媒体。备份与证据：`~/.dsh/backups/story-profile-wsl-20261125-091457/`。

<a id="superagent-media-desk-integration"></a>

2026-11-23：macOS 日常 `superagent` profile 通过配置层加载已安装 Media Desk `2.7.0-winter.14` 的 `media-desk` 与 `image-generation` skill；团队提示词 revision 2 提供 `dsh-superagent-media-desk` 接入指引。主会话和执行器均能发现这些技能，业务操作明确使用 Media Desk 的包根目录适配器、独立数据 home、Wiki 与服务 URL。日常 Superagent 重启及全部健康检查通过，默认模型保留 `me/group/never-stuck`，两个插件继续使用远程发布包。

独立资料库中的真实模型工单完成了模拟飞书请求、作品创建、成稿接收、测试封面生成与媒体接收，执行器报告 ready，最终模拟飞书回复包含作品 ID、正文绝对路径及两项回执。制作请求为 accepted，成稿受理回执恰好一项，本机模拟图片服务恰好调用一次。日常接口读取现有 4 件作品成功，241 个 Notes 文件逐字节保持不变；本轮未执行付费生图，也未向真实飞书发送验收消息。

Superagent 类型检查、构建和 6 项文档测试通过，双语部署指南及配置示例已补齐。配置、提示词与验收材料位于 `/Users/winter/.dsh/backups/superagent-media-desk-integration-20261123-133833/`，完整工单结果见其中的 `smoke-result.json`。

<a id="media-desk-skill-release"></a>

2026-11-22：Media Desk [v2.7.0-winter.14](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.14) 已发布并更新公开市场，固定提交为 `9d6abde17df431a8844a45098c88635ed2c33a3c`。共用业务 skill 组织创作与规则学习，Agent 直接修改 Notes；同包 CLI 只读取与校验。生图使用独立全局 skill，配置沿用 `~/.config/image-generation/.env`。有效规则文件由插件登记为待审，用户启用后供下一次制作固定版本并逐条自检。

隔离远程安装验证了真实 DSH Web、86 个运行文件、npm CLI 符号链接、离线提案读取和插件登记启用。macOS 日常 `media` profile 已从远程固定提交安装，3085 重启与浏览器硬刷新通过；两个全局 skill 和 `~/.local/bin/media-desk` 指向该安装包。209 个 Notes 文件逐字节保留，4 件作品、3 条规则、原生请求记录和 profile 用户补丁保持不变。启动恢复清理一条已有受理回执的保存日志，更新三件作品的完成时间，Session 保留原字节并追加恢复数据；旧助手模型设置被移除，原生会话继续使用自己的模型。

229 项完整插件测试、语法检查、构建、16 项文档与 3 项规范检查通过；远程验收发现 `.13` 的 npm 符号链接入口未执行，`.14` 修复后另有 8 项针对性检查通过。`.13` Release 已注明使用修订版，标签未覆盖。公开包 SHA-256 为 `5f343c5fffd7ec641ea50d39483f9f0471faf722f1428f7761a02f1cca3f10d2`，下载校验一致。本轮未执行付费生图。备份与证据：`/Users/winter/.dsh/backups/media-desk-winter14-20261122-8nx0e9wp/`。

<a id="media-desk-direct-files"></a>

2026-11-21：Media Desk [v2.7.0-winter.12](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.12) 已发布并更新公开市场，固定提交为 `837ee85afb4a8827e850e2808989177b5bf5d571`。日常改稿由 Agent 原生文件工具直接写入，`media_desk_validate` 只校验已保存文件的格式和登记身份。直接编辑立即生效，失败轮次不会回滚，也不生成业务撤销条目；结构化成稿与媒体任务沿用原有流程。

macOS 独立 `media` profile 已从远程固定提交安装，3085 重启与浏览器硬刷新验收通过，五个工作台视图入口及原有作品正常显示。隔离远程安装和本机安装均核对了 62 个运行文件与发布提交一致。原有 179 个 Notes 文件逐字节保留，配置未变，会话日志保留原始字节并追加一条 `session/end-seed`。启动恢复清理了一条已有回执的停机日志，并更新生产完成时间与回执。语法检查、客户端构建、210 项插件测试、16 项文档检查与 3 项规范检查通过。

Release 包 SHA-256：`f77a724f4d838066b19861a7b792052056d488d83ff6bae7565e131e0b2fe064`，公开下载校验一致。配置、数据备份与验收证据位于 `~/.dsh/backups/media-desk-winter12-20261121-7_t_q995/`。

2026-11-21：macOS 的 Story／Writer 拆分及 Oh Story `0.1.31` 固定 Tag 安装，见[当日迁移与安装记录](archive/docs/HANDOFF-changelog-2026-11-21.md)。

2026-11-20 Shadow Mind `0.2.2`／`0.2.3` 发布与远程安装：

- [v0.2.2](https://github.com/winterhuan/dsh-shadow-mind/releases/tag/v0.2.2) 先发布原生审查工作台，[v0.2.3](https://github.com/winterhuan/dsh-shadow-mind/releases/tag/v0.2.3) 随后补齐导出 API JSDoc 并修正随机种子回归测试；市场最新版本固定到 `17aa2e79f095e5827baea9118185e2653e29f4e6`。
- `web` profile 已从远程提交安装 `0.2.3` 并完成服务重启、配置回读和 45 KB Web HTML 健康检查；类型检查、Host/Client 构建、29 项测试、包检查与父仓库 hygiene 通过。包检查保留一个 Client CJS/ESM 格式提示。

2026-11-08／09：Writer、Shadow Mind 与插件包名修正见[月初发布记录](archive/docs/HANDOFF-changelog-2026-11-08-09.md)。

<a id="new-api-release"></a>

2026-11-12 New API 管理台发布与远程安装：

- [v1.0.0-winter.1](https://github.com/winterhuan/dsh-new-api/releases/tag/v1.0.0-winter.1) 已公开发布并加入[插件市场](https://winterhuan.github.io/dsh-creative/index.json)；日常 `web` 从该远程标签安装，原有依赖及配置保留。重启与硬刷新后，设置页、运行组件、固定标签来源和市场详情均通过真实浏览器验证。
- 插件语法检查、构建和 13 项测试通过；隔离 DSH 验证鉴权、代理与全局余额刷新，证据见 `.artifacts/dsh-new-api-fix-verification/`。安装前备份及本机验收材料位于 `~/.dsh/backups/dsh-new-api-release-20261112-210815/`。真实站点认证与每日定时签到尚未验证。

<a id="media-desk-native-release"></a>

2026-11-14 Media Desk 原生创作与 Notes 发布：

- [v2.7.0-winter.2](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.2) 已发布并加入[插件市场](https://winterhuan.github.io/dsh-creative/index.json)；日常 `web` 从固定 Git 标签升级，原有其他依赖保留。浏览器已验证新版本、两个运行组件、原生输入和历史作品加载。该补丁修复媒体保存列表被素材路径校验拦截的问题；`v2.7.0-winter.1` 保留为历史版本。
- 本机迁移前备份 profile、Media Desk 和历史文件。两个旧作品的正文、成稿、固定 AI 原稿与九张已接受图片已迁入 `~/wiki/notes`，文字及图片字节核对通过；旧 Notes 文件保持原内容，索引仅追加本数据目录的导航。备份及验收材料位于 `~/.dsh/backups/media-desk-release-20261113-2.7.0-winter.1/`。
- 插件语法检查、构建、191 项完整并发测试、文档 16 项和规范 3 项检查通过。隔离固定 Git 包验证配置、加载及浏览器产物哈希；真实浏览器覆盖问答与批准、成稿接受、Notes 当前稿复制和导出、选段改稿回执、语言与主题、附件及重启后旧会话恢复。未发送附件硬刷新后需重新添加；保存文字草稿和已发送附件历史保留。
- 有界真实模型验收使用 `magpieme/group/qwen-max`，验证 llm-wiki 加载、来源读取、两轮研究与策划／脚本持久接受。Token 和缓存数据包含原生上下文、工具及来源读取，不单独衡量技能开销；测试 Wiki 不证明事实或写作质量。付费 HTTP 生图、真实订阅登录及 Linux／Windows 未验证。

<a id="media-desk-readable-files"></a>

2026-11-14 Media Desk 文件整理与远程更新：

- [v2.7.0-winter.3](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.3) 已发布、更新市场并安装到日常 Web。作品以标题命名，重名加短编号，图片按作品归档。
- 停服务备份后，history 移入 `notes/.media-desk/history/`，105 个文件减至 19 个；保留最近 5 个版本与撤销及仍引用的快照。两份正文、18 张图、其他 Notes 文件与依赖保持原值；浏览器验证标题路径、9 张图加载和原生会话恢复。
- 语法检查、构建、195 项测试（并发数 2）、整理幂等与回滚验证通过。Wiki 检查排除内部快照，8 项回归及全库结构检查通过。证据：`~/.dsh/backups/media-desk-readable-files-20261114-172220/`。
- 规范检查通过；文档 14／16 项通过，两个失败均为未修改的 Superagent README 配对记录与限制章节格式。

<a id="media-desk-single-journal"></a>

2026-11-14：Media Desk [v2.7.0-winter.4](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.4)已远程更新，保存双日志合并为一份，无引用的过期撤销文件自动清理，保留五条近期历史与重启撤销；197项测试、备份副本整理及日常正文／18张图片校验通过。备份：`~/.dsh/backups/media-desk-single-journal-20261114-182829/`。

<a id="superagent-git-market-release"></a>
2026-11-14 Superagent Git 发布：

- [v0.1.0](https://github.com/winterhuan/dsh-superagent-prototype/releases/tag/v0.1.0) 包含预构建入口，补齐公开包元数据并加入[市场](https://winterhuan.github.io/dsh-creative/index.json)。本机独立 `superagent` profile 来源为 `github:winterhuan/dsh-superagent-prototype#v0.1.0`；浏览器显示仓库来源与五个运行组件，全部健康检查通过。
- `web` 的十个相关会话及工作区登记已迁出；业务库与工作目录保留，原始会话字节、账号、策略和提示词保持完整。独立登录启动和服务管理已配置。
- 类型检查、构建、1197 项测试和文档检查通过；未触发真实模型工作。迁移备份在 `~/.dsh/backups/superagent-profile-migration-20261114-191943/`，远程切换备份与验收证据在 `~/.dsh/backups/superagent-git-release-20261114-202739/`。

<a id="antfarm-profile-migration"></a>

2026-11-14：Antfarm `0.3.3` 拆分至独立 `antfarm` profile（3083），以 `~/.dsh/bin/dsh-antfarm` 管理，登录启动尊重手动停止。运行库、四个原生会话、人设工作区与历史字节校验通过；日常 `web` 移除插件，保留原项目会话。备份：`~/.dsh/backups/antfarm-profile-migration-20261114-210138/`。

<a id="media-desk-chat-simplification"></a>

2026-11-14：Media Desk [v2.7.0-winter.5](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.5) 移除聊天底部的已接受作品卡片，更新市场及日常 Web。语法、构建、40 项相关测试、文档与规范检查通过；浏览器确认保存回执仍保留，正文及原生聊天正常。备份：`~/.dsh/backups/media-desk-hide-work-receipts-20261114-221943/`。

<a id="media-desk-global-review"></a>

2026-11-14：Media Desk [v2.7.0-winter.6](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.6) 补清全局复盘先列举作品、再读取 Notes 与固定 AI 原稿的路径，误用任务编号时返回纠正提示；证据不足仍可提交空规则，提案须用户审阅。已更新市场及日常 Web；语法、构建、51 项相关测试、文档与规范检查通过，121 个 Notes 内容文件及 18 张图片字节不变。备份：`~/.dsh/backups/media-desk-global-review-20261114-230714/`。

<a id="media-desk-review-empty-id"></a>

2026-11-15：Media Desk [v2.7.0-winter.7](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.7) 修复复盘空 ID 读取，明确指标的 `itemId` 关联；已更新市场及日常 `web`，固定 Git 安装、重启、硬刷新及产物字节核对通过。

- 语法、构建、198 项测试、16 项文档与 3 项规范检查通过。真实 GPT-6 Luna 复盘读取两篇 Notes 正文、固定 AI 原稿及对应指标，阶段已接受；三条建议仍为 `proposed`。没有 `Work not found` 错误；普通 `read` 的 `offset: 0` 在改为 `1` 后恢复成功。
- 99 个既有 Markdown 文件与 28 个实体图片文件字节不变，既有作品、原稿、指标和其他插件依赖保持原值。索引新增建议，重启更新所有权锁；现有清理策略删除三份旧索引快照和一份无引用撤销文件，撤销文件已备份。
- 备份：`~/.dsh/backups/media-desk-read-empty-id-20261115-071916/`；复盘与完整性证据分别为其中的 `evidence/daily-review-result.json`、`evidence/integrity.json`。

<a id="student-workbench-release"></a>

2026-11-15：Student 0.2.1 发布独立学习工作台，验证与保留结果见[记录](archive/docs/HANDOFF-changelog-student-2026-11.md#student-workbench-release)。

<a id="student-legacy-display"></a>

2026-11-15：Student 0.2.2 恢复旧学习档案显示，验证与备份见[记录](archive/docs/HANDOFF-changelog-student-2026-11.md#student-legacy-display)。

<a id="student-full-migration"></a>

2026-11-15：经家长确认，`qiqiStudy` 全部学习记录已迁入格式 2，原数据、profile 配置和原生对话保留；CLI 校验及日常 Web 的编辑、保存、翻页、图形预览和互动课显示验证通过。缺失的历史日期、帮助、目标及答案依据仍待核实，不影响新记录保存。迁移脚本、原始目录与完整性证据：`~/.dsh/backups/student-full-migration-20261115-12fo9mjy/`，最终结果见 `evidence/final-integrity.json`。

<a id="student-profile-migration"></a>

2026-11-15：Student 改由独立`student`profile（3084）启动；20份历史会话完整保留，学习档案及账号字节不变，日常Web与creative移除Student。服务管理、登录启动及浏览器验收通过；备份：`~/.dsh/backups/student-profile-migration-20261115-me2r3aej/`。

2026-11-15：自媒体工作台[v2.7.0-winter.8](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.8)统一原生状态查询，已发布、更新市场；200项全量及6项定向测试通过。发布备份：`~/.dsh/backups/media-desk-native-state-20261115-64wegg9x/`。

2026-11-15：MediaDesk拆分至独立`media`profile（3085），日常`web`移除插件；5个原生会话、164个内容文件及其他依赖与补丁保留。启停、重复启动保护和登录启动尊重手动停止验证通过。迁移备份：`~/.dsh/backups/media-profile-migration-20261115-eemd1snw/`。同日，自媒体工作台[winter.9](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.9)改进作品编号、读取上限和策划纠错提示；17项定向测试、语法、构建与规范检查通过，未重跑真实模型。市场及独立`media`远程更新，浏览器确认两个组件运行；Notes正文不变，启动恢复更新回执、完成时间及会话缓存。备份与完整性证据：`~/.dsh/backups/media-desk-tool-feedback-20261115-jfabe1v1/`。

2026-11-16：Writer [v0.2.1](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.1) 已发布并更新市场；工作台默认定位原生 `novels` 工作区，按既有目录结构发现 12 个作品候选，并只列出同工作区的 Writer 会话。`web` 与 `headless` 已从远程标签安装并重启 Web。

- 类型检查、构建、229 项测试和桌面 DSH 验收通过；包 SHA-256：`3ecf4f241a9703b367fd61010884e7cbfe3e31443be082d3ec0b2431600a6765`。
- 备份：`~/.dsh/backups/writer-release-0.2.1-20261116/`。窄屏 Ego 验收受本机 token 重定向阻断，未声称通过。

<a id="writer-0.2.3"></a>

2026-11-17：Writer [v0.2.3](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.3) 已合并 `main`、打标签发布并加入市场；日常 `web` 从 `v0.2.1` 升级到该远程标签，`headless` 仍为 `0.2.1`。扫描写作项目时跳过不可读或缺少长/短篇标记的候选目录，不再把这类目录列为作品或追加扫描错误。类型检查、构建、242 项测试与 16 项文档检查通过；`--dump-config` 合成保留用户的 `gptImageBaseUrl` 补丁，其他直接依赖与用户补丁不变。Release 包 SHA-256：`30d76416423413c77a2640b5f2adf3c3e58e685c396f5b23cd758e00f50aff41`。备份：`~/.dsh/backups/writer-release-0.2.3-20261117-220544/`。Web 重启后浏览器验收通过：工作台正常打开，`novels` 工作区 12 个项目、5 个拆文库与 3 个扫榜照常列出，未出现扫描错误提示。

<a id="writer-0.2.4"></a>

2026-11-18：Writer [v0.2.4](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.4) 已发布并更新公开市场，独立 `writer` profile 从远程标签安装，3086 服务重启后浏览器显示两个组件运行中。写作入口使用原生对话与右侧写作栏，独立小说创作工作台已移除。现有会话、文件树与文稿预览验收通过。类型检查、构建、233 项测试、16 项文档检查和 3 项规范检查通过。隔离 DSH 另验证模型完成后自动刷新、脏稿保留、保存与窄屏明暗主题。3,586 个历史与书稿文件中，3,585 个逐字节一致，当前会话保留原始字节并追加一条 `session/end-seed`。用户配置与其他直接依赖保留。Release 包 SHA-256 为 `d2b295c64149fb5c4682098a6ffa48014d89ffebffd7385e6162c5b8ba04ea06`，公开下载校验一致。备份与证据位于 `~/.dsh/backups/writer-release-0.2.4-20261118-e16l6qtv/`。

<a id="writer-0.2.5"></a>

2026-11-19：Writer [v0.2.5](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.5) 修复写作栏 Markdown 表格预览，已发布并更新公开市场。独立 `writer` profile 从远程标签升级，3086 服务重启；浏览器确认扫榜文稿中的两张表格渲染为表格，列对齐和横向滚动正常。类型检查、构建、234 项测试、16 项文档检查和 3 项规范检查通过。3,586 个会话、文稿和书稿文件升级前后逐字节一致，其他直接依赖与用户配置保持不变。Release 包 SHA-256 为 `646ec5f532e408e8f9addfc3863beb79d4fe4948d3600a790061bada42753c05`。备份与验收证据位于 `~/.dsh/backups/writer-release-0.2.5-20261119/`。

<a id="media-desk-winter10"></a>

2026-11-19 发布 Media Desk [v2.7.0-winter.10](https://github.com/winterhuan/dsh-media-desk/releases/tag/v2.7.0-winter.10)，公开市场和本机独立 `media` profile 均已更新。复盘只反映已提交的编辑。在 100 篇稳定作品的回归测试中，单篇进度读取只打开目标正文。207 项插件测试、语法检查、客户端构建和 3 项规范检查通过。3085 服务重启后，浏览器硬刷新加载了五个视图入口，并打开了复盘页。升级前后的 25 篇作品记录、102 个 Notes 文件和 3 个 profile 数据文件逐字节一致。启动恢复清理了一条已有回执的停机日志，该日志不含作品修改。配置、数据备份及验收证据位于 `~/.dsh/backups/media-desk-winter10-20261119-123716-8YzfTJ/`。

<a id="writer-0.2.6"></a>

2026-11-19：Writer [v0.2.6](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.6) 已合并 `main`、发布并更新公开市场。DSH 技能入口使用原生写作角色和当前生效技能目录，其他宿主的部署、Dashboard 与更新说明按需读取；朱雀设置释放订阅并忽略过期凭据响应，保存按本次回读确认；技能状态检查在单次调用中复用目录哈希。

- 类型检查、构建、237 项测试、16 项文档检查和 3 项规范检查通过。隔离 DSH 验证设置保存与重载、书稿编辑保存及 GFM 表格预览；外部模型与朱雀 API 未实测。固定输入的技能状态调用中位耗时从 243.00 ms 降至 125.44 ms；9 个 skill 入口字符数减少 27.3%，不等同于 token 数。
- 首次安装时，WSL 的既有 `web` profile 从远程标签由 `0.2.2` 升级到 `0.2.6`；随后已拆分至 [Writer 独立 profile](#writer-profile-wsl)。当时 3080 服务重启后，浏览器确认两个组件运行、发布来源和写作设置加载正常。隔离与日常远程安装均核对 542 个运行文件和技能文件与发布提交一致；公开 Release 下载校验一致。macOS 的独立 `writer` profile 未在本轮更新。
- 配置、凭据、附件与会话完整保留，其他直接依赖及用户补丁不变。61 个受保护文件中，60 个逐字节一致，一个空会话保留原始记录字节并追加一条 `session/end-seed`；完整解压所有 Zstandard 帧后核验。当前 WSL 工作区未发现书稿，日常验收没有创建测试作品。
- Release 包 SHA-256 为 `d5fa1cad2878c5f2ce46f517a7a71ed44d2d333ec8bec28edbcac0e8a81357a9`。配置、数据备份及验收证据位于 `~/.dsh/backups/writer-release-0.2.6-20261119-044158-9p8ysugv/`。

<a id="writer-profile-wsl"></a>

2026-11-19：WSL 的 Writer 已从 `web` 拆分至独立 `writer` profile，默认写作模式，端口为 3086，使用固定远程 `v0.2.6`。`web` 已移除 Writer，其他直接依赖及用户补丁保持不变。原有一个 Writer 会话及工作区登记迁入 `~/.dsh/profiles/writer/data/`，书稿工作区路径保留。

- 浏览器确认原对话、写作栏、远程版本与两个运行组件正常，3080 插件列表不再包含 Writer。服务重复启动复用已有进程，`dsh-sre restart writer` 只重启 Writer；已启用 systemd 用户服务自动启动，手动停止标记沿用现有机制。
- 59 个受保护文件逐字节一致，包含迁移会话、其他会话、附件、凭据和原有配置；工作区登记仅转移该 Writer 会话。安装的 542 个运行文件和技能文件与发布提交一致，浏览器没有页面错误。备份与证据位于 `~/.dsh/backups/writer-profile-migration-20261119-045433-xqtdw4ml/`。
- 服务源码新增 `dsh-writer` 并接入统一管理。Python 语法、Shell 语法、Linux 安装与 macOS 控制器保留验证通过；本轮未修改插件源码。macOS 仍使用已有 Writer 控制器，本次只验证安装器保留行为，未在 macOS 启停服务。

<a id="writer-0.2.7"></a>

2026-11-19：Writer [v0.2.7](https://github.com/winterhuan/dsh-writer/releases/tag/v0.2.7) 已合并 `main`、发布并更新公开市场。技能按作者授权范围改稿，默认直接修改目标正文；短篇拆文保留同源续跑进度，按源文记录结构与反转，构思按当前题材和阶段选读资料。短篇精修与交付沿用用户指定的逐节字数下限，封面命令读取配置的密钥变量，DSH 导入直接进入原生流程。

- 类型检查、构建、28 项定向测试、16 项文档检查和 3 项规范检查通过。隔离命令样例验证局部改稿范围、精修后的逐节字数门槛，以及封面两条通路的默认、自定义和缺失凭据；封面验证使用模拟接口，未运行真实模型写作或付费生图。
- WSL 独立 `writer` profile 从远程固定标签升级，3086 服务重启后，浏览器确认版本、远程来源和两个运行组件。隔离与日常 DSH 原生技能发现均确认 15 个技能，日常安装的 541 个运行及技能文件与发布提交一致；97 个受保护的数据和配置文件逐字节保留，其他直接依赖与用户补丁不变。macOS 的 `writer` profile 未在本轮更新。
- Release 包 SHA-256 为 `e3daee2c5c90d83826efa74b5e5311334b3d131d77917dbd24ed67851ddf00ff`。发布包和本机验证材料位于 `.artifacts/writer-release-0.2.7-20261119-063341/`。

<a id="writer-0.2.8"></a>

2026-11-19：Writer 0.2.8 发布共享角色与技能生成适配；远程包、市场、验收范围和备份见[记录](archive/docs/HANDOFF-changelog-writer-2026-11-19.md#writer-0.2.8)。

<a id="writer-oh-story-profile"></a>

2026-11-20：两端[写作服务](HANDOFF.md#independent-service-profiles)统一为同一远程发布包，旧源码归档于 `archive/dsh-writer/`。两端各717个安装文件一致；浏览器、脚本语法与安装器备份验收通过。默认标准模式，旧会话兼容声明一致。

原始会话记录与书稿均保留；两端各一个原有空会话追加模式选择记录并刷新缓存，本机另追加会话初始化结束记录。未发送模型请求；WSL既有模型列表认证失败仍存在。临时代理与验收隧道已关闭。

本机备份及浏览器证据：`~/.dsh/backups/writer-oh-story-20261120-065322-sg1o_12d/`；WSL备份：`~/.dsh/backups/writer-oh-story-20261120-070756-4u23e7vk/`。其中 `evidence/` 保留配置、安装文件和数据差异核验。

<a id="new-api-removal"></a>

2026-11-20：WSL 日常 `web` profile 已卸载 `@winterhuan/dsh-new-api`，服务重新启动并通过 HTTP 就绪检查。浏览器确认已安装列表和设置菜单均无 New API 管理台，原接口返回与不存在的接口相同的响应；其余四个插件保持安装，43 个其他 profile 配置及用户补丁文件的校验值不变。本轮未删除业务数据、GitHub 仓库或历史 Release。

父仓库已移除 `plugins/dsh-new-api` 子模块登记和当前集成文档入口。市场 `gh-pages` 已发布下架改动，公开索引回读为 8 个条目，不含该插件，其余条目不变。

<a id="short-drama-experiment-removal"></a>

2026-11-20：父仓库移除 `plugins/dsh-short-drama` 独立界面试验的子模块登记和当前文档入口，短剧工作台统一由 Oh Story fork 维护。[独立插件提案](.agents/notes/rejected/architecture/2026-11-08-short-drama-canvas-workbench.zh.md)转为拒绝记录，保留原提案及未实现范围，不将媒体运行时设想记为已交付能力。远程仓库与 Git 历史保留。本机日常 profile 和市场均未安装该插件，本轮未修改安装配置或重启服务。

<a id="workbench-provider-wsl"></a>

2026-11-20：WSL 的 `media`、`student`、`superagent`、`antfarm` profile 补入 `me` provider，复用 `web` 已有的 `https://winterhuan-workbench.hf.space/v1`、`ME_API_KEY` 引用与四项文字模型配置。`web`、`writer` 保留已有配置，六个服务均通过实时 provider 注册回读；原默认模型和其他 provider 保留。配置自动加载，无需重启。

Media Desk 的 HTTP 生图设置使用相同网关、`loomy/qwen-image-3.0-pro`、`1024x1024` 与 Base64 返回。直接调用曾返回有效 PNG；插件随后两次调用均收到 Loomy 上游账号暂不支持图片生成的 406，另测 Seedream 路由也是 406，MiniMax 路由返回 502 无图片。已保存配置不代表生图服务稳定可用。备份、图片与验证证据位于 `~/.dsh/backups/workbench-provider-20261120-110804/`。

<a id="plugins-sync-20261120"></a>

2026-11-20：WSL 发布并验证 5 个插件，市场索引和日常安装已同步。各版本、验收结果和备份位置见[当日记录](archive/docs/HANDOFF-changelog-2026-11-20.md)。


## Student 0.2.8：单元课程与独立内容审查（2026-11-27）

发布、验收限制和数据保留见[记录](archive/docs/HANDOFF-changelog-student-2026-11.md#student-028)。

## Student 0.2.10：复用已有教材（2026-11-27）

发布、材料选择和备份见[记录](archive/docs/HANDOFF-changelog-student-2026-11.md#student-0210)。
