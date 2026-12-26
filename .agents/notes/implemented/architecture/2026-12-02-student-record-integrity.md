# Agent Note: Student record ownership and retry integrity

Status: implemented

English | [中文](2026-12-02-student-record-integrity.zh.md)

## Problem

A generated classroom and its original answers must remain associated after interruption, retries and delayed grading. Moving data into SQLite alone does not establish these guarantees.

## Decision

Package composition follows [Study fork ownership](2026-12-04-study-openmaic-fork.md); the behavioral rules below remain in force.

Follow the [interactive-course workflow](2026-11-12-student-learning-flow-architecture.md#interactive-course). Student retains actual provider facts; it does not perform an additional review or independently grade answers.

1. One running Host owns the workspace database. Normal writes require storage outside the workspace, additional writable roots and temporary directories. The UI and native tool use authorized Host operations.
2. Save course identity and selected materials before external submission. Bind the accepted job to the original learner, account and origin. Unknown submission outcomes must not trigger a second classroom.
3. Read results from the original classroom and learner partition. Preserve original response identity and answer bytes; reject conflicting answers. Retain multiple submissions as separate records.
4. Match official grades to the original question and submission. Delay and repetition must not transfer another answer’s score. Missing scores remain unknown; repeated reads can add or correct official feedback.
5. A temporary outage can return saved results with a stale notice. Authentication failures, changed ownership and altered original answers remain explicit failures.
6. Cutover removes old learning records and backups once, preserving imported textbooks and the optional profile. A committed marker protects new courses and results on subsequent restarts. The [storage guide](../../../../plugins/dsh-study/docs/storage-v2.md) owns exact storage behavior.

Import workers retain native DSH sessions in a separate background directory. Persisted task state links to the original conversation page, and a task-history list scoped to the owning learning workspace covers sessions without a direct task link. This avoids filling the learning workspace or adding a viewer sidebar. Background sessions do not register a separate DSH workspace; startup migration removes only older matching workspace registrations, preserving directories and session logs. Earlier import records are archived and can be restored for viewing. History restoration disables tools and rejects model steps: a completed worker no longer has its temporary submission tools and cannot safely become an ordinary chat. Page parsing has an independent queue; whole-book processing stays serial within each workspace because paid reviews share one budget ledger.

Textbook recovery persists attempt counts and retry deadlines. Automatic source corrections use the existing journaled Markdown replacement, preserving the SQL page identity and a copy of the preceding draft. Manual drafts are never replaced automatically. Review uncertainties retain their cost reservations; bounded retries reuse successful results. Only reviewed source revisions can publish and confirm a book.

## Alternatives considered

**Direct Agent edits to formal JSON or SQLite.** Rejected because independent file writes cannot reliably retain ownership and atomic related updates.

**Additional review and grading gates.** Removed from this workflow. Student stores official feedback and leaves missing scores ungraded instead of producing a second assessment.

**Backup restoration and offline multiwriter merge.** Out of scope. Imported materials remain intact; old learning history is deleted at the explicitly selected cutover.

## Verification

- Queue and native-runtime tests cover new uploads during whole-book processing, retained background-project logs and restoration without model or tool execution.
- Regression tests cover duplicate admission, source changes, upload failure, accepted-job polling and unknown outcomes without duplicate classrooms.
- Result tests preserve empty and ungraded responses, delayed corrections, repeated answers and question-specific official grades.
- Real classroom results remain readable after restarting the same Host. Cutover tests preserve textbook bytes and external symlink targets while removing retired records once.

## Consequences

Provider scoring can be wrong; Student does not certify it. Provider outages can delay results. Only one Host may write a workspace database. Cleanup is destructive for old learning history and offers no in-place downgrade.
