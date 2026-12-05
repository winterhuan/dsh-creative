# Student 互动课程发布记录（2026-12-04）

<a id="student-interactive-courses"></a>

2026-12-04：Student [v0.2.22](https://github.com/winterhuan/dsh-student/releases/tag/v0.2.22) 已发布并更新公开市场，macOS 日常 `student:3082` 从固定远程提交安装并重启。教材正文和页图作为附件生成互动课程，课程列表打开原课堂并保存官方学习结果。CLI、额外审课、独立评分与掌握度、每日计划、手动同步、练习单和学习备份恢复入口已删除。

首次切换已清理 `qiqiStudy` 的旧学习记录和 Student 学习备份；已确认档案、两本教材、244 页、94 个章节及 1,383 个教材文件保持不变，数据库完整性和外键检查通过。新课程与结果按切换标记保留，不提供旧学习记录的原位降级。原有运维备份不属于本次业务清理范围。

186 项测试、类型检查、Host／Client 构建、独立打包及远程固定提交安装通过。隔离真实课堂用《小蝌蚪找妈妈》第 1—4 页生成 10 个场景，四份验收回答与官方评分在 Host 重启后仍可读取。验收答案不是孩子成绩。日常浏览器确认 0.2.22、两个组件运行，教材正文、页图和选页制课入口可用。139 个运行文件与发布提交一致，其他 profile 设置保留。Windows、手机端及教学评分正确性未验收。

公开 Release 包 SHA-256 为 `892b012cc44a97e1f7af306917c0dc1768d7452694eb018ee64fc8d79d15ca56`，下载校验一致。发布包、日常前后校验与浏览器证据位于 `plugins/dsh-student/.artifacts/release-0.2.22/`；真实课堂证据位于该子模块 `.artifacts/interactive-course-20261204/`。

2026-12-04：Student [v0.2.23](https://github.com/winterhuan/dsh-student/releases/tag/v0.2.23) 已发布并更新公开市场，macOS 日常 `student:3082` 从固定远程提交安装并重启。Agent 沿用官方 `openmaic_generate` 的参数、提示词和课堂链接返回方式，工具内部等待同一任务完成；Student 保留选材附件与任务记录。制课不再以教学或展示技能为前置条件，`study_course` 只读课程。用户原要求进入模型可见消息，Agent 补充制课说明时仍完整保留。

192 项测试、类型检查、Host／Client 构建、16 项文档检查和固定远程安装验收通过。隔离真实课堂用《小蝌蚪找妈妈》第 1—4 页生成 8 个场景，Agent 一次调用生成工具，完成后才返回真实课堂链接。验收时输入的“每次一个任务、先尝试再提示、最后两道独立检验”原样提交；正文与四张页图分别上传，中文和不生成视频仅为本次显式选项。课堂可打开并显示教材图示与两项独立检验，未逐题验证课堂互动或重新读取学习结果，也未验证 Windows、手机端或本次日常浏览器界面。

日常安装的 141 个运行与资源文件和发布提交一致；1,383 个教材文件、数据库各表内容和原 profile 配置前后相同，数据库完整性与外键检查通过。日常 HTTP 返回鉴权响应，服务启动正常。公开 Release 下载包 SHA-256 为 `092f9db2c24a1fb85a8ea9bdb40a8105ea03e38098924b9617283c974d6d47d9`，下载校验一致。发布与日常安装证据位于 `plugins/dsh-student/.artifacts/release-0.2.23/`，真实课堂证据位于该子模块 `.artifacts/generation-flow-20261204/`。


<a id="study-openmaic-fork"></a>

2026-12-04：Study [v0.5.0](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.0) 基于 THU-MAIC/dsh-openmaic fork 发布，根目录包为 `@winterhuan/dsh-study`。教材与课程模块迁入 `src/student/`，官方工具和展示直接注册，只有一个客户端；移除嵌套包与 Proxy 拦截。父仓库改用 `plugins/dsh-study` 子模块，原检出及忽略的证据保存在 `.worktrees/retired-dsh-student/`。市场发布固定提交版本，保留旧 Student 历史并标明已迁移。

macOS 日常 `student:3082` 停止后移除旧包，再安装固定远程提交并启动。插件页显示 `0.5.0` 和两个运行中的组件，知识库仍显示两本教材。1,383 个教材文件、数据库各表和原 profile 配置前后校验一致；完整性与外键检查通过。preset、Host ID、凭据键、数据库路径和切换标记不变，没有再次执行旧记录清理。日常安装客户端与发布产物哈希一致。

类型检查、干净构建和 187 项测试通过。旧固定远程包升级到新固定远程包的独立验收保留凭据，验证四个工具、四个官方技能、三个展示调用与单一客户端；原生教材接口的隔离 TLS 验收通过。真实《小蝌蚪找妈妈》第 1—4 页附件制课完成并打开六页课堂；既有课堂的原回答和官方分数能够回读。Windows、实体手机、新课堂完整答题评分和教学效果未验收。

发布包 SHA-256 为 `20f07c72d4d61cede4dccdde8f70ae894a1ceb9f298fc076f24882258cec79ae`。发布、远程升级、日常前后校验和浏览器证据位于 `plugins/dsh-study/.artifacts/release-0.5.0/`。在线课堂服务仍由 OpenMAIC 提供，fork 的源码更新需要维护上游合并。

<a id="study-requirement-review"></a>

2026-12-04：Study [v0.5.2](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.2) 已发布到公开市场，macOS 日常 `student:3082` 安装了固定远程提交 `99ed27427d6644b4875aea3252754ad931b9b402`。教材制课先展示完整 `requirement`，用户可以确认、提出修改或保留草稿。各场景按教材顺序描述画面、教师台词、孩子的动作与作答反馈。用户确认后才上传教材并提交生成。图片、视频和语音按 OpenMAIC 服务端配置生成，课程列表可查看媒体警告。

类型检查、构建、192 项测试、发布包和远程 Git 安装验证通过。公开下载的发布包通过 SHA-256 校验。日常客户端硬刷新后显示 0.5.2、两个运行组件和原有两本教材。升级前后 1,383 个教材文件、学习库各表、profile 配置、凭据及其他直接依赖校验一致，原有一门互动课保留。确认卡已在隔离 DSH 验证，本次未生成新课堂。证据位于 `plugins/dsh-study/.artifacts/release-0.5.2/`。

<a id="study-engaging-courses"></a>

2026-12-04：Study [v0.5.1](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.1) 已发布并更新公开市场，macOS 日常 `student:3082` 从固定远程提交 `9f4a4da7f173d379b8096acb76b5a72452146ad5` 升级。Agent 默认根据教材与学段设计活动、孩子的行动和反馈，将具体设计写进生成请求；本次制课要求优先，已受理任务继续使用原设计和参数。

188 项测试、类型检查、干净构建、16 项文档和 3 项规范检查通过；打包及固定 Git 隔离安装验证工具隔离、共享凭据保留和单一客户端。日常硬刷新后确认版本、两个运行组件、两本教材及课文内容；1,383 个教材文件、学习库各表、profile 配置、凭据和其他直接依赖保持不变。公开下载 SHA-256 与本地一致，证据位于 `plugins/dsh-study/.artifacts/release-0.5.1/`。

真实模型采样覆盖语文、数学和明确风格限制，拦截生成调用而未创建课堂。本版未验证实际课堂互动、孩子的兴趣或学习效果；模型对教材细节的忠实程度仍需检查。Windows 和实体手机未验收。
