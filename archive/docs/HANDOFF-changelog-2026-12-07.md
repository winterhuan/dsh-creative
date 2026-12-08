# 2026-12-07 本机环境变更记录

本文件保存当日发布与验收事实；当前版本见 [HANDOFF](../../HANDOFF.md)。

<a id="study-knowledge-complete"></a>

2026-12-07：Study 0.5.22 补齐 B 版错题书架和课本管理，并与 Phone 0.1.11 修复新码重复配对新增设备的问题。两者已发布，市场和 macOS 日常 Student 已更新。Study 类型检查、构建、261 项测试覆盖、16 项文档和 3 项规范检查通过；原有 Chrome 登录用例超时后独立复跑 3/3 通过。真实 DSH 验证题目核对、课本关联、收录、配对、深色和窄布局。Phone 63 项 JVM 测试、构建、lint 和模拟器配对测试通过；lint 的 Kotlin 分析器异常后单 worker 复跑通过。使用新配对码及重试后电脑只有一条记录，沿用既有签名覆盖升级保留 41 个应用文件、数据库和配对设置。日常换包前后 4,115 个学习文件、数据库、配置和凭据一致。旧版重复授权可手动撤销，不按手机名称合并；实体手机与 Windows 未验证。备份：~/.dsh/backups/student-release-0.5.22-20261207/；证据：plugins/dsh-study/.artifacts/knowledge-followup/、phone/.artifacts/pairing-fix/ 和 phone/evidence/release-0.1.11/。

<a id="study-knowledge-performance"></a>

2026-12-07：Study 0.5.21 修复知识库枚举目录时重复解析全部处理与审核记录，并补齐 B 版书架的搜索筛选、课本状态、正文校对进度与管理入口。已发布、更新市场并安装到 macOS 日常 Student；真实 DSH 知识库请求由 55.24 秒降至 7.03 秒，刷新由 41.94 秒降至 4.85 秒。类型检查、构建、260 项测试、16 项文档与 3 项规范检查通过；浏览器验证搜索筛选、整课阅读、知识地图、管理入口、深色及窄屏。换包前后 4,115 个学习文件、数据库、配置和凭据一致；Phone 实机及 Windows 未验收。备份：`~/.dsh/backups/student-release-0.5.21-20261207/`；证据：`plugins/dsh-study/.artifacts/knowledge-fix/`。
