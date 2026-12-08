---
description: "Student 的职责：教材、错题、互动课程、Host 统一写入与原始学习证据。"
---

# 学生学习

[English](student.md) | 中文

## 概述

从知识库选择教材章节或单元，生成互动课程，并在学习侧栏继续原课堂。Host 保存官方课堂原题、回答、反馈和评分，不独立判分或计算掌握度。本文定义跨组件职责，使用与配置见[包说明](../../plugins/dsh-study/README.zh.md)。

## 目录

- [职责归属](#ownership)
- [资料与学习证据](#evidence)
- [存储与切换](#storage)
- [相关约定](#related)
- [开发备注](#dev-note)

<a id="ownership"></a>
## 职责归属

| 部分 | 职责 |
| --- | --- |
| 知识库 | 保留已确认教材、目录及出处，展示学科错题本并维护课本关联，提交用户选定的章节或单元。 |
| Phone | 保存拍摄原图、当前错题编辑及待同步内容，经人工确认后请求 Host 收录。 |
| Student skill | 核对已受理选材，调用课程生成和同记录重试。 |
| Host | 保留生成身份，上传正文与页图附件，保存官方结果。 |
| SQLite | 保存教材元数据、课程和结果，拒绝版本冲突。 |
| OpenMAIC | 生成并播放课堂，提供原始提交与官方批改记录。 |

DSH 管理工作区、原生会话、模型与权限。Student 使用现有 preset、Slot、工具和 Remote，不建立第二套对话运行时。模型调用 `openmaic_generate`，界面通过受授权 Host 打开课堂和读取结果。短活动使用当前会话，不创建每日计划或另一个辅导 Agent。

课本上传同时持久化解析请求；电脑独立继续，每个工作区最多并发解析 3 页，重试同一请求不重复处理。逐页解析独立于整本处理；同一工作区的整本任务仍串行执行，保护共享审核预算。课本解析、知识目录生成和错题识别使用受限的原生 DSH Agent，在独立后台项目运行并保留会话。课本录入与错题页面通过原有对话／轨迹页面打开记录，不新增栏位；教材与错题仍归属原学习工作区。旧版导入会话归档保留，查看时恢复该条，可再次手动归档。恢复的任务 Agent 不能调用模型或工具；DSH 保留其输入输出，不随错题清理删除。

上传齐页后自动审核正文、有限次修正并发布知识目录。暂时故障按持久化延迟重试，复用已完成审核和候选。人工稿保留，修正达到上限仍明确显示问题。默认值、费用上限和 Jev 代理自检见[课本处理说明](../../plugins/dsh-study/README.zh.md)。

[Study fork 职责](../../.agents/notes/implemented/architecture/2026-12-04-study-openmaic-fork.zh.md)定义单包集成和保留的 Student 身份。

<a id="evidence"></a>
## 资料与学习证据

Host 在模型执行前保存生成请求、所选正文、页图和配套示范音频身份。教材与原音频作为附件上传，教学要求单独提交；Agent 补充说明时完整保留用户原要求。OpenMAIC 负责课堂设计和展示。没有额外的 Student 草稿或课程复核步骤。

课堂结果绑定原账号、学生、学期和课程。读取按回答身份保存原题、原回答及官方反馈。未评分和暂无作答分别显示；重复读取不会覆盖原回答，服务暂不可用时可显示已保存结果。

课程流程不提供独立评分、掌握度、每日计划、手动同步或完成步骤。原课堂由课程列表继续打开。错题识别将同次录入的全部照片作为一份试卷读取，合并跨页上下文并保留多页出处；只生成候选，人工核对后收录；关联教材不生成课程或掌握度。

短活动由受保护的 Host 记录保留来源版本、续学位置和独立尝试，作答消息与辅导反馈留在当前原生会话，模型不能提交孩子回答或家长确认。已核对音频片段与可选再练使用保留依据，官方课堂成绩保持独立。决策见[直接学习](../../.agents/notes/implemented/feature/2026-12-08-student-learning-phase-one-spec.zh.md)与[作答卡片和音频](../../.agents/notes/implemented/feature/2026-12-08-student-learning-phase-two-spec.zh.md)。

<a id="storage"></a>
## 存储与切换

一个 Host 负责工作区学习库，多端访问同一 Host。Phone 错题支持离线确认并排队同步，版本冲突需人工核对；课堂结果不支持独立离线编辑合并。SQLite 位于普通学习 Agent 可写目录之外，教材、图片和媒体仍留在工作区。权限约束针对正常沙箱；机主提权或不受限程序不在保证范围内。

错题只保留当前内容、必要原图和课本关联，不提供历史档案或回收站。课本管理中的配对统一授予所选工作区的课本与错题访问权限。旧课本配对不自动授予错题访问权限，需重新配对；细节见[错题使用说明](../../plugins/dsh-study/README.zh.md)。

首次使用新流程时，Host 保留已导入教材、目录、正文和页图，一次性清除旧学习记录与学习备份。切换标记保证之后启动保留新课程与结果。Student 不提供备份恢复入口；详细范围见包说明和存储说明。

<a id="related"></a>
## 相关约定

流程范围与端到端验收见[互动课程的交付与验收](../../.agents/notes/implemented/architecture/2026-11-12-student-learning-flow-architecture.zh.md#interactive-course)。

[课程设计](../../.agents/notes/implemented/architecture/2026-11-12-student-learning-flow-architecture.zh.md)与[记录一致性](../../.agents/notes/implemented/architecture/2026-12-02-student-record-integrity.zh.md)记录本轮决策及验收边界。[Skill Viewer](skill-viewer.zh.md)可查看已安装的技能和参考。

<a id="dev-note"></a>
## 开发备注

无。
