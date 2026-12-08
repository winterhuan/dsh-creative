# 2026-12-08 本机环境变更记录

本文件保存当日发布与验收事实；当前版本见 [HANDOFF](../../HANDOFF.md)。

<a id="study-lesson-audio"></a>

2026-12-08：Study [0.5.29](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.29)发布课文示范音频，支持原音播放、变速、循环、搜索和随课上传；市场及macOS日常Student已更新固定远程包。类型检查、构建、290项测试、文档和规范检查通过；真实DSH验证上传、播放、跨单元隔离及窄屏深色布局。英语教材七份原音已关联对应单元，重启可用；原文件摘要一致，既有数据库记录和4,214个学习文件保留。功能边界见[包说明](../../plugins/dsh-study/README.zh.md#使用示范音频)。备份与验收：本机忽略目录`output/english-audio-20261208/`。

<a id="study-mistake-notebooks"></a>

2026-12-08：Study [0.5.28](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.28) 与 Phone [0.1.14](https://github.com/winterhuan/dsh-student-phone/releases/tag/v0.1.14) 发布学科错题书架、按需原题预览、多区域原图查看和两步核对；连续核对后进入录入收尾，未核对候选阻止提前结束；Phone 首张照片保存后才创建录入，两端提供空录入清理。市场和 macOS 日常 Student 已更新至固定远程包，安装产物与发布提交一致，配置和其他直接依赖保留。Phone APK 从已提交 main 构建，沿用前版签名，附 SHA-256；未连接实体手机。

Study 类型检查、构建、280 项全量测试及后续针对性回归、16 项文档与 3 项规范检查通过。Phone 构建、64 项单元测试、4 项仪器测试通过；360dp／1.3 倍字号复测通过，lint 为 0 errors、31 warnings。独立真实 DSH 验证空录入清理、连续核对与结束、多来源查看、390px 详情及深色主题；日常页面验证已收录题目。换包前后学习文件摘要一致；教材学科修正经过 Host，保留已有确认状态。双语设计记录见[错题本决策](../../.agents/notes/implemented/feature/2026-12-08-student-mistake-notebook-experience.zh.md)；私有数据清点、备份和合成验收材料保存在本机 Git 忽略的 `output/student-mistake-implementation-20261208/`。

<a id="study-knowledge-load"></a>

2026-12-08：Study 0.5.27 修复知识库加载时的重复全库扫描。错题书架按需加载、先显示题目，关联候选复用课本目录，离开标签后暂停刷新；数据库提交使缓存失效，正文摘要校验与中断恢复检查保留。固定 Git 包已发布至 [Release](https://github.com/winterhuan/dsh-study/releases/tag/v0.5.27)，市场及 macOS 日常 Student 已更新，独立远程安装和日常浏览器验收通过。类型检查、构建、全量测试、新增回归、文档和代码规范检查通过；文档引用扫描误读本地诊断图片后，排除该本地副本并复跑通过。换包前后学习文件、数据库逻辑记录和配置摘要一致。Windows 和 Phone 未验证。备份与验收材料保存在本机 Git 忽略的 `output/knowledge-load-20261208/`。
