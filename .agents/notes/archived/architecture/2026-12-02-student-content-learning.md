# Agent Note: Student learning from the knowledge library to the sidebar

Status: implemented
Archived: 2026-12-04

English | [中文](2026-12-02-student-content-learning.zh.md)

## Problem

Selecting a textbook should lead directly to an interactive course, resumable sidebar learning and retained original answers. The earlier daily-plan, standalone problem-learning and parent-verification requirements add work outside this primary flow.

## Decision

Use the latest interactive-courses-only prototype: select a chapter or unit, save the request and source snapshot through the Host, author a teaching draft in the native session, review and generate the classroom, open it from the sidebar, then synchronize submitted answers through the same Host.

### Retain and remove

Retain sources, native sessions, complete courses, content review, history, SQLite and Host writes. Remove standalone problem learning, daily scheduling, automatic subject rotation, daily allowances and parent verification queues from the new entry. Existing plans and components are not prerequisites and their history is not deleted. Offline multi-device merge and automatic whole-unit scheduling are out of scope.

### Implementation ownership

[Course operations](../../../../plugins/dsh-student/packages/winterhuan/student/src/records/courses.ts) own admission, preparation, continuation and synchronization. Agents author drafts; the Host assigns identities and validates relationships. Questions and criteria are reviewed before publication; classroom answers persist before assessment review. Failure preserves original answers. Navigation and unowned short chat messages remain in their original conversation without guessed association or a permanent verification queue.

The [record service](../../../../plugins/dsh-student/packages/winterhuan/student/src/records/service.ts) stores existing document schemas in SQLite with transactional related writes and version comparison. Migration validates and backs up one snapshot before cutover; old JSON remains without dual writes. Restore adds missing rows, preserves current and newer records, and reports conflicts. Format 1 requires prior conversion. Under normal sandbox policy, private storage stays outside workspace, extra writable roots and system temporary directories.

The [learning sidebar](../../../../plugins/dsh-student/packages/winterhuan/student/src/client/learning-content.tsx) is registered as the production entry. Requests appear before model execution; polling is read-only, while explicit continuation generates or reviews. Rejections retain reasons. Unsubmitted plans can be revised; submitted courses require an explicit replacement request from the library. Availability, playback completion and content review do not establish mastery.

## Verification

Storage and business tests cover rollback, duplicate admission, answer preservation, model failure, repeated synchronization, changed grading, changed sources and restore conflicts. Actual macOS filesystem writes to private storage are denied, Seatbelt Shell writes fail, and workspace draft writes succeed. The isolated DSH production build displays shelf, lesson reading and course sidebar and has migrated synthetic records to SQLite with persisted admission.

The real external service generated a classroom and retained its job identity. Post-generation review timed out twice. One complete measurement used 51,539 input bytes across six scenes: the model started responding at 3.18 seconds and finished at 118.58 seconds; the operation took 119.56 seconds. Review rejected rewritten questions and incorrect grading criteria, so real playback and learner-answer synchronization remain unverified. Daily profiles and learner data have not been updated.

Course navigation and generation omit unrelated classroom-history verification. Generated questions that differ from the approved list are rejected before any model call, as confirmed by regression tests. With an empty review cache, rereading the same real classroom took 707 milliseconds and the early comparison took 8 milliseconds, with zero model calls; this does not measure generation speed for a valid course. Course and profile schemas load separately. Official openmaic-teach, render, widget and slide support immediate explanations in conversation; complete courses retain the same asynchronous job. All 612 tests passed. Actual DSH checks cover wide light and narrow dark views, SQLite course status and rejection details.

## Alternatives considered

Keeping two independent content types expands answer ownership and recovery, so the latest user requirement selects interactive courses only. Model-written formal files cannot provide related-record transactions, so the Host owns writes. A general workflow engine is unnecessary; existing native sessions, generation and review services suffice.

## Consequences

Storage and review depend on Host availability. Review outages delay feedback while preserving original answers. Restore only fills missing records, leaving conflicts for explicit handling. Teaching correctness and each platform's sandbox behavior require separate verification.

The [record integrity proposal](../../proposed/architecture/2026-12-02-student-record-integrity.md) continues to own evidence and migration constraints. This decision partially supersedes daily-learning and unit-course entry designs; compatible original-answer, actual-date and assistance rules remain valid.
