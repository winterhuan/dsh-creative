# Agent Note: Bounded answer cards, reviewed audio and evidence-based practice

Status: implemented
Archived: 2026-12-09

English | [中文](2026-12-08-student-learning-phase-two-spec.zh.md)

## Problem

Embedded interactive content cannot be trusted to save grades or identify a learner. Sentence listening needs reviewed timing, and practice suggestions need specific evidence rather than time spent or inferred mastery.

## Decision

Supported Host templates return bounded text or choices through their actual frame identity and question nonce. Authenticated Host operations validate ownership, question revision and retry identity. An attempt and its outbox entry commit together; recovery checks native inbox history before redelivery. Feedback is attached to the exact saved attempt in the current conversation. Arbitrary generated JavaScript remains display-only.

Audio transcripts bind ordered, nonoverlapping segments to exact audio bytes. Edits create drafts; explicit human review enables sentence controls. Historical activities retain their audio and transcript version. Playback and self-reported reading record those actions only, without microphone capture or pronunciation grading.

At most three optional suggestions derive from explicit source marking, hints in saved attempts or a learner marking a reviewed segment unclear. Dismissal applies to that evidence; newer independent parent-confirmed resolution suppresses old question evidence. Model opinions remain tutoring feedback. [Direct learning](2026-12-08-student-learning-phase-one-spec.md) owns source retention and session placement.

## Alternatives considered

Accepting scores from generated JavaScript would bypass ownership and evidence checks. Automatically approving transcripts would make bad timing look authoritative. Daily quotas and another mastery ledger would add inference without reliable evidence.

## Consequences

Templates support text, single and multiple choice; free chat is not a recorded attempt. Native inbox deduplication preserves saved answers when a durability acknowledgement fails. Suggestions remain optional and can be absent. Retained media consumes database space. Whole-recording playback remains available without reviewed text.

Tests cover invalid frame identities, immutable attempts, transcript bounds and revisions, pending delivery reconciliation and hint evidence. Browser acceptance verifies template submission and synthetic sentence playback, speed, looping and text hiding. Real recording alignment and teaching quality require human review; automated transcription is not provided.
