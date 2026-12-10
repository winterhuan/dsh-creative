# 2026-12-09 本机环境变更记录

本文件保存当日发布与验收事实；当前版本见 [HANDOFF](../../HANDOFF.md)。

<a id="study-local-speech"></a>

## Study 本地语音分句

2026-12-09：Study [0.5.35](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.35) 已发布、更新市场并远程安装到日常 Student。默认复用本地 SenseVoice，按原音停顿生成待核对分句；配置与限制见[音频说明](../../plugins/dsh-study/README.zh.md)。隔离 DSH 完成真实转写、三种格式解码与核对保存，类型、构建、测试及规范检查通过。日常服务已重启，运行文件匹配发布提交，原学习文件、数据库与配置保持不变。日常页面硬刷新后确认版本、两个组件运行、本地模型就绪，原课本、课程、会话与最近学习列表加载正常。备份与证据：`output/study-release-0.5.35/`、`output/study-local-speech/`。

<a id="study-learning-continuity"></a>

2026-12-09：Study [0.5.34](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.34) 已发布、更新市场并从固定远程提交安装到 macOS 日常 Student。支持最近学习的原题、实际回答与反馈回看，听读位置与文字草稿恢复，语音接口生成待核对分句，以及人工确认教材关联建议后按章节或知识点选题练习。

类型检查、构建、308 项测试、16 项文档检查和 3 项规范检查通过；最终选题布局调整另通过 7 项针对性测试。真实隔离 DSH 已验证三项流程、浅色与深色窄屏；固定 Git 远程安装的 238 个运行文件与发布提交一致，插件详情显示两个组件运行中，Release 回下载 SHA-256 校验通过。日常 Student 已重启，浏览器硬刷新后确认原有会话、课程、课本书架和最近学习列表加载；4,222 个学习文件、64 张原有表、3 份配置及其他直接依赖保留。语音草稿须配置兼容接口；外部语音识别与时间对齐质量尚未实测。备份与证据：`output/study-release-0.5.34/`。

<a id="study-tutoring-answers"></a>

2026-12-09：Study [0.5.33](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.33) 已发布、更新市场并从固定远程提交安装到 macOS 日常 Student。教具答案经确认后进入同一会话；听读支持逐句听辨、跟读录音或上传、回放和提交后切换下一句；错题根据实际回答提供提示、有效关联课页补讲和同类题练习。

类型检查、构建、295 项测试、16 项文档检查与 3 项规范检查通过。真实隔离 DSH 验证教具作答、音频上传、错题提示、同类题及刷新回看；远程安装的 222 个运行文件与发布提交一致，Release 回下载 SHA-256 通过。日常服务重启后，浏览器确认现有会话、课程和辅导入口加载；4,222 个学习文件、64 张原有表、3 份配置及其他直接依赖保留。实体麦克风授权与采集、真实语音理解质量未验收。备份与证据：`output/study-release-0.5.33/`。

<a id="study-openmaic-tutoring"></a>

2026-12-09，Study [0.5.32](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.32) 发布，市场和 macOS 日常 Student 已更新固定远程包。学课文、听读英语和练错题从当前会话发起 OpenMAIC 对话辅导。移除 `study_activity`、专用题卡、续学和再练入口。听读消息可播放示范录音，逐句文本在知识库核对。

类型检查、构建、291 项测试、文档和规范检查通过。真实隔离 DSH 用示例材料和确定性模型验证三类选材、教具、聊天作答及音频播放，固定 Git 安装与 Release SHA-256 已核对。日常浏览器确认三个入口和错题选材，升级前后核对 4,222 个学习文件、64 张数据库表和 3 份配置。截图见 `output/student-openmaic-conversation/`。

<a id="study-linked-pronunciation"></a>

2026-12-09：Study [0.5.31](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.31)已发布，市场与macOS日常Student已更新固定远程包并重启。关联课页的原页注音默认折叠，手动展开后关闭外层再打开，注音重新收起；远程隔离包与日常语文第72页均通过真实DSH验收。22项针对性测试、类型检查、完整构建及规范检查通过，Release下载包SHA-256一致。4,221个学习文件、64张原有数据库表、3份配置及其他直接依赖保留。备份与证据：`output/student-annotations-release-20261209/`。

<a id="study-conversation-learning"></a>

2026-12-09：Study [0.5.30](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.30)发布当前会话内学习、独立重答和人工核对后的逐句听读，已合入主线、更新市场及macOS日常Student。远程包、作答反馈、刷新续学、历史定位和合成逐句音频验收通过；日常已有课堂与七份原音可用。类型检查、构建、301项全套测试及1项新增重试回归、16项文档与3项规范检查通过。4,221个学习文件、52张原有表、3份配置及其他依赖保留。真实录音与教学质量须人工核对，Windows和Phone未验收。边界见[包说明](../../plugins/dsh-study/README.zh.md#在当前会话中学习)，备份与证据：`output/student-learning-release-20261209/`。
