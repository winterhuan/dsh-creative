# Agent Note: OpenMAIC tutoring from Student materials

Status: implemented

English | [中文](2026-12-09-student-openmaic-conversation.zh.md)

## Problem

Student had two ways to ask and answer questions within one DSH conversation. A dedicated short-activity record added a second submission and resume flow alongside OpenMAIC teaching aids. When comparing the same arithmetic question in both interfaces, the user chose the OpenMAIC interaction and confirmed there was no short-activity learning data to migrate.

## Decision

Passage, listening and mistake entries send a native user message with confirmed material to the current Session. Host validates the selected revision and uses the native message identity for retry admission. The Agent loads `openmaic-teach` and uses OpenMAIC's teaching tools as needed. Learners can share answers or observations in the same conversation.

The library owns reviewed sentence timing and binds each transcript revision to the original audio digest. A listening turn includes the recording and any reviewed text and timing. The full classroom has its own result workflow for officially graded answers.

## Alternatives considered

**Use OpenMAIC for teaching and retain the Student answer tool.** This would preserve structured attempts, pause positions and evidence-based suggestions while keeping the two submission behaviors the user asked to consolidate. The earlier workflow remains documented in the [activity decision](../../archived/feature/2026-12-08-student-learning-phase-one-spec.md) and [answer and audio decision](../../archived/feature/2026-12-08-student-learning-phase-two-spec.md).

## Consequences

Conversation history retains the learner's chat replies and teaching aids. Local answers inside an OpenMAIC aid are visible there for the current render. Historical short-activity tables remain in existing databases; normal tutoring writes to native DSH sessions.

Isolated real DSH verification uses confirmed fixture materials and a deterministic adapter to load the teaching skill, display an OpenMAIC aid through each entry, and continue after a chat reply. Model teaching quality depends on the selected model.
