# Agent Note: Direct learning and resumable activities

Status: implemented
Archived: 2026-12-09

English | [中文](2026-12-08-student-learning-phase-one-spec.zh.md)

## Problem

Short passage study, listening and mistake practice need retained answers and a resume position without creating another conversation or confusing them with official classroom results.

## Decision

Study places the three entry points in the existing right sidebar and source details. Material and question cards remain in the current DSH conversation with its ordinary composer. The Host stores immutable source text and media, separate attempts, checkpoints and a pending message in protected SQLite tables. Accepted retries keep their identities; revisions reject stale edits. Independent retries preserve earlier answers and hints.

The [classroom decision](../architecture/2026-11-12-student-learning-flow-architecture.md) continues to own official OpenMAIC results. Short activities add explicit answer evidence without restoring daily scheduling, mastery inference, CLI operations or retired learning tables. The [card and audio decision](2026-12-08-student-learning-phase-two-spec.md) owns feedback and optional practice.

## Alternatives considered

A separate learning page would split material from the questions and answers that explain it. Storing new answers in the original mistake would destroy the evidence being practised. Reusing retired tables would couple this feature to an unrelated legacy cutover.

## Consequences

Pause retains a checkpoint; resume returns to the owning conversation. End records an activity boundary, not mastery. Host-confirmed answers survive refresh and restart; local drafts are best-effort recovery, never confirmation of a saved answer. Native session history loads before locating older evidence. Existing textbooks, mistakes, courses and official grades remain intact.

Persistence tests cover rollback, duplicate and conflicting retries, ownership, stale revisions, independent retries and source-byte retention. Real DSH acceptance uses synthetic material and a deterministic model; it verifies same-session entry, answers, feedback, refresh and audio playback, not pedagogical quality.
