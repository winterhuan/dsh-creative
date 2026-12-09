# Agent Note: 从 Student 材料发起 OpenMAIC 辅导

Status: implemented

[English](2026-12-09-student-openmaic-conversation.md) | 中文

## 问题

Student 在同一 DSH 会话里提供两种问答方式。专用短活动记录与 OpenMAIC 教具并存，另有提交和续学流程。用户看过同一道口算题在两处界面里的表现后，选择了 OpenMAIC 交互，并确认当前没有需要迁移的短活动学习数据。

## 决策

课文、听读和错题入口把已核对材料作为原生用户消息发到当前会话。Host 校验选择时的材料修订，按原生消息身份处理重试。Agent 加载 `openmaic-teach`，按需使用 OpenMAIC 教具。孩子可以在同一对话分享答案或观察。

知识库负责已核对的分句时间，将文本修订与原音摘要绑定。听读消息带入录音及可用的已核对文本和时间。完整课堂有自己的作答及官方结果流程。

## 备选方案

**使用 OpenMAIC 教学并保留 Student 答题工具。** 这会保留结构化尝试、暂停位置和有依据的建议，同时保留用户要求合并的两种提交行为。旧流程见[短活动决策](../../archived/feature/2026-12-08-student-learning-phase-one-spec.md)与[作答和音频决策](../../archived/feature/2026-12-08-student-learning-phase-two-spec.md)。

## 影响

会话历史保留聊天回答与教学卡片。OpenMAIC 教具内的作答在本次打开的教具内可见。已有数据库保留旧短活动表，日常辅导写入原生 DSH 会话。

隔离的真实 DSH 使用已核对的测试材料和确定性适配器验证三个入口均加载教学技能并显示 OpenMAIC 教具，也验证聊天作答后继续辅导。实际辅导质量取决于所选模型。
