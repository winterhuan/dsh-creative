# Agent Note: Study companion presentation and learning guidance

Status: implemented

English | [中文](2026-12-15-study-companion-guidance.zh.md)

## Problem

Learners need to know where they stopped. The old floating window put preferences beside the main action and covered workbench controls. Reading the prompt could play a past reply, and automatic narration could interrupt a recording.

## Decision

The [learning companion](../../../../plugins/dsh-study/docs/learning-companion-spec.md) defaults to an inline view on the home screen and shows an avatar when collapsed or narrow. The current suggestion has one main action. The workbench keeps the other choices. The browser remembers manual placement and character selection.

The companion follows the active exercise. Listening and recitation favor the current session, then the most recent position in the same workspace. Opening a position checks its version. Ordinary exercises provide a local first step on request or append a draft to the conversation. Recording, original audio and dictation interrupt narration. Formal exams silence the companion.

## Alternatives considered

**Enlarge characters or add skins.** A larger character uses exercise space and leaves the narration and recording problems unresolved.

**Ask a model for a recommendation every turn.** Flexible wording adds latency and text transfers. Resume positions, active questions and exam state still require the original records.

## Consequences

The workbench leaves more space for exercises. When collapsed, the avatar takes one click to show suggestions. A saved position indicates where to resume. Learning records determine completion. Local hints cover recognized arithmetic expressions, and learners decide whether to send a draft for other questions.
