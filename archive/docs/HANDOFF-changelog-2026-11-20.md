# 2026-11-20 插件同步记录

2026-11-20 源码、市场与 WSL 本机安装同步：

- 发布 Student `0.2.5`、模型设置增强与技能查看器 `0.1.9`、Antfarm `0.3.4`、Media Desk `2.7.0-winter.11`；各仓库源码、预构建包、新标签与 GitHub Release 已推送，公开附件 SHA-256 校验一致。Media Desk 分页测试显式使用 120 秒内部等待，完整并发测试通过。
- 市场索引已部署至 GitHub Pages，保留历史版本并补入 Shadow Mind `0.2.1`，共 9 个插件。9 个公开固定提交的包名、版本及组合声明通过校验，公开索引与发布索引完全一致。
- WSL 的 `web`、`student`、`antfarm`、`media` 从固定远程 Git 提交更新并重启，隔离安装和日常真实浏览器均验证版本、运行组件及无页面错误；隔离 Media Desk 另验证文章、关闭自动生图、中英文与明暗主题。全部 9 个插件的运行文件与发布内容一致。Oh Story 沿用 `0.1.28`，其发布清单核对源码提交与预构建提交；Writer、Superagent 未重启，macOS 与云端未更新。
- 全仓类型检查与构建通过；Media Desk 的 `typecheck` 仅为 JavaScript 语法检查。各插件及父仓库测试合计 2,349 项通过；Media Desk 首次完整测试超时后，修复内部等待预算并完整重跑 208 项通过。
- 33 个配置文件字节不变，profile 清单仅变更目标依赖来源。304 个数据文件中 288 个字节不变，5 个会话仅追加且原字节完整保留，其余 11 个为缓存、所有权锁、SQLite 与启动状态；25 篇作品的中英文共 50 份正文及引用快照哈希一致，Antfarm 数据库完整性通过。未调用付费模型，Superagent 待配置仓库和 Shadow Mind 空职责目录保持现状。

发布包、检查日志、浏览器截图与完整性证据位于 `.artifacts/plugin-sync-20261120/`，最终比对见 `installation-verification.json`。
