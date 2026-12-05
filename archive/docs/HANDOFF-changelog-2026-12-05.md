# 2026-12-05 本机环境变更记录

<a id="study-auto-parsing"></a>

2026-12-05：Study [v0.5.7](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.7) 发布并更新 macOS 日常 Student。课本照片与解析请求一起持久化，手机断开后电脑仍继续，每工作区最多并发 3 页，一页失败不阻断其他页；重复上传及同一请求重试不重复解析。课本解析、知识目录生成和错题识别创建有名称的原生 DSH 会话，录入页面显示状态、模型、开始时间、错误及会话入口。旧记录无关联时不重跑。

208 项 Study 测试、类型检查、构建、隔离原生 Host 和固定 Git 安装通过。5 页并发验收达到 3 页上限，1 页失败后其余 4 页完成；重复上传和旧队列请求未新增解析会话。真实浏览器验证上传自动处理、进度及三类会话入口。升级前后三本课本、两门课程、1,527 个教材文件、数据库各表、profile 配置、凭据和其他依赖一致。升级后将英语课本剩余 66 页补排，开始时 3 页解析、63 页排队，保留之前 9 页。证据及备份位于 `plugins/dsh-study/.artifacts/release-0.5.7/`。

Phone [v0.1.10](https://github.com/winterhuan/dsh-student-phone/releases/tag/v0.1.10) 随上传提交固定请求编号，重连识别已受理任务；排除的照片不自动请求解析。先更新 Study，再覆盖安装 Phone。macOS 原生构建、60 项 JVM 测试、2 项模拟器端到端测试及 lint 通过；0.1.9 覆盖升级后 26 个应用数据库、资料和配对文件逐字节一致，沿用官方签名。设备测试覆盖电脑独立完成、重连不重跑、正文与候选同步、冲突保护、单页错误恢复及断线状态。证据位于 `phone/evidence/release-0.1.10/`。未测试实体手机，模型识别质量仍需人工核对。

原生错题会话额外保留输入图像、输出和候选提交，不随结束录入或删除错题清理。相同示例的固定密度文本估算增加约 1,067 tokens，图像输入未变；该估算不代表提供方计费。并发缩短等待，单页速度仍受模型响应影响。

<a id="phone-textbook-sync"></a>

2026-12-05：Phone [v0.1.9](https://github.com/winterhuan/dsh-student-phone/releases/tag/v0.1.9) 修复「正文不属于此页面」阻断课本同步的问题，支持当前正文 `content/current.md`、重新解析候选 `pending/*.md` 与旧版 `revisions/*.md`。单页内容错误保留在该页及待处理中，其他页面继续同步；内容错误不再误报电脑断线，成功重试清除错误。

从 main 使用 macOS 原生 Gradle 构建，沿用官方签名发布 APK 与 SHA-256 文件，versionCode 为 10。59 项 JVM 测试、5 项模拟器测试、Android lint（0 errors）、同提交 GitHub CI、16 项文档检查、3 项规范检查通过。隔离真实 DSH 验证当前正文、候选采用、人工稿与冲突保护、单页错误恢复、断网识别和错题识别关联；浏览器与手机界面分别确认课本到达及连接正常。0.1.8 覆盖升级后 12 个应用私有文件逐字节一致，正式 APK 与通过设备测试的 APK 字节一致，下载回来的 Release 文件也通过 SHA-256 校验。SHA-256 为 `60059027619e1966c399642df5d751cf44e9692b163b31f61f49666aaa7f0db0`，证据位于 `phone/evidence/release-0.1.9/`。没有修改日常学习数据，也未测试实体手机或真实模型识别质量。

<a id="study-unified-pairing"></a>

2026-12-05：Study [v0.5.6](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.6) 已发布并安装到 macOS 日常 Student；手机统一在「知识库 → 课本管理 → 配对 Phone」配对，授予当前工作区的课本与错题同步权限。错题书架、分科错题本和课本相关错题移除重复授权按钮。旧课本专用授权仍需重新配对。

类型检查、构建、24 项相关测试、隔离原生配对与权限检查、固定 Git 安装通过。真实 DSH 验证管理页二维码可同时访问课本与错题，旧课本授权仍被拒绝访问错题；日常浏览器核对三个标签、唯一配对入口与文案。升级前后两本课本、两门课程、1,383 个教材文件、数据库各表、profile 配置、凭据及其他直接依赖一致。证据与备份位于 `plugins/dsh-study/.artifacts/release-0.5.6/`。

Phone [v0.1.8](https://github.com/winterhuan/dsh-student-phone/releases/tag/v0.1.8) 更新错题页配对指引，从 main 使用 macOS 原生 Gradle 构建，沿用官方签名发布 APK 与 SHA-256 校验文件。构建、JVM 测试、lint 和同提交 CI 通过；模拟器验证 0.1.7 覆盖升级到 0.1.8、新提示、测试课本、数据库记录和本机标记文件保留。没有新增数据库迁移；系统运行标记 `profileInstalled` 随升级更新。证据位于 `phone/evidence/release-0.1.8/`。本轮未复测实体手机扫码或真实模型识别。

<a id="study-subject-notebooks"></a>

2026-12-05：Study [v0.5.5](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.5) 已发布，电脑「知识库」依次显示「课本书架」「错题书架」「课本管理」三个同级标签。错题按数学、语文、英语独立收录，保留原题出处、人工确认和课本关联；课本阅读页仍可查看相关错题。标签切换保留阅读位置和当前错题编辑。错题仅保留当前内容及必要原图，不提供历史档案或回收站。

类型检查、构建、24 项相关测试、16 项文档检查、3 项规范检查和固定 Git 安装验证通过。隔离真实 DSH 验证三个标签、课本管理、分科错题本、切换时草稿保留与课本相关错题。发布包 SHA-256 为 `d0d2679cca7485e91d10be39a8bbbc59237ae5d879704c2940ff73e8a6c2a7bb`；日常 `student:3082` 已升级并核对三个标签；两本课本、两门课程、1,383 个教材文件、数据库各表、profile 配置、凭据及其他直接依赖保持一致。证据与升级前备份位于 `plugins/dsh-study/.artifacts/release-0.5.5/`，完整录入与同步证据另见 `release-0.5.4/` 和 `phone/evidence/prototype-fidelity-20261205/`。

Phone [v0.1.7](https://github.com/winterhuan/dsh-student-phone/releases/tag/v0.1.7) 从合并后的 main 构建并发布 APK 与校验文件。CI 构建、JVM 测试与 lint 通过；模拟器验证离线收录、重启保留与 Room 迁移，隔离局域网同步已验证。官方 0.1.6 覆盖升级到 0.1.7 后，测试课本和本机标记文件保留，数据库版本 2→3 且完整性检查通过。APK SHA-256 为 `5261e082c7f86c260c09b939909d03a144f5dd960a71f20f60694c3782e20d57`。真实手机拍摄效果与真实模型识别准确率未验证。

发布 APK 使用旧 Windows 构建机的 `/mnt/c/Users/maiscrm/.android/debug.keystore` 重新签名，证书与官方 0.1.6 一致；本机受保护备份为 `~/.android/student-phone-signing/official-debug.keystore`，签名文件未入库。CI 默认调试签名每次构建可能不同，后续发布需继续核对证书；构建来源、证书和升级证据位于 `phone/evidence/release-0.1.7/`。

<a id="study-conversation-tutoring"></a>

2026-12-05：Study [v0.5.3](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.3) 已发布到公开市场，macOS 日常 `student:3082` 安装固定远程提交 `fc66473ff4a6ace51c1a4f0cc55c7a72a300c82a`。课程旁的「聊聊这课」和学习结果中的「讲讲这题」将上下文追加到输入框，保留草稿和附件，用户发送后开始辅导。教学卡片、互动工具和幻灯片显示在回复下方；展开使用原生弹窗。制课要求区分先后步骤与并列情形，题量只在用户明确限定时作为硬性要求；用户要求检查课程时可读取原始课堂 JSON。

类型检查、干净构建、195 项测试、16 项文档检查、3 项规范检查以及发布包和固定 Git 安装验证通过。隔离真实 DSH 验证三类教学内容、草稿和附件保留、弹窗关闭、刷新恢复及浅色／深色与窄屏；日常客户端显示 0.5.3、两个运行组件、两门课程和两本教材，「聊聊这课」正确填入草稿，未发送消息。公开下载包 SHA-256 为 `48c3bbe84b357bc7da38eb6a2382ab37a65e5e1646d921f87c42375ee8067abc`。

升级前备份学习库和 profile 配置，仅清理《小蝌蚪找妈妈》记录中已废弃的 `generationOptions`，以便现行严格校验继续读取该课程；源码未恢复旧字段定义。其余课程内容、链接、学习结果、1,383 个教材文件、配置、凭据及其他直接依赖校验一致。发布材料、备份和验收证据位于 `plugins/dsh-study/.artifacts/release-0.5.3/`。本次未重新验证真实模型辅导质量，也未生成新课堂；卡片内作答不会自动传回助手或写为官方学习结果。
