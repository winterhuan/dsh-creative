# Agent Note: Student interactive-course workflow

Status: implemented

English | [中文](2026-11-12-student-learning-flow-architecture.zh.md)

## Problem

Textbook selection, course generation and official learning results need one continuous path. Requiring agents to author learning JSON, run a CLI, arrange daily plans or independently grade answers adds steps and conflicting sources of truth.

## Decision

Package composition follows [Study fork ownership](2026-12-04-study-openmaic-fork.md); the behavioral rules below remain in force.

The [OpenMAIC tutoring decision](../feature/2026-12-09-student-openmaic-conversation.md) defines how library selections enter the current conversation.

<a id="interactive-course"></a>
### Interactive-course delivery and acceptance

Student 0.2.22 provides library selection → interactive-course generation → classroom access → official results. The [package guide](../../../../plugins/dsh-study/README.md) describes current behavior; the daily installation changes only through a separate release.

1. Select confirmed textbook pages and choose “Generate interactive course”. Teaching instructions are optional. Reuse an existing learner profile; a missing profile does not block generation. Users do not run a CLI or maintain a DSH service address.
2. The study skill continues the admitted course. The Host freezes selected Markdown and page images, uploads them as attachments and sends only teaching goals and instructions as the generation requirement. OpenMAIC designs the teaching steps, interactions and questions.
3. The Student course list opens the official classroom and later returns to the same classroom. Opening and resuming study are UI responsibilities, outside the skill.
4. “View learning results” reads and saves the original questions, answers, official feedback and scores. Missing scores remain ungraded. No submissions means no learning results, and the user can check later. Student does not independently grade, estimate mastery or require a completion action.

### Failure and persistence

Attachment failures and definite generation refusals can retry on the same Student course. Accepted jobs retain their identity and are polled. An unknown submission outcome blocks duplicate generation; it must not silently create another classroom. Changing the learner, account or service origin cannot reuse an old job.

Results merge by original response identity. Delayed grades update the same answer; missing later feedback does not erase a saved grade. A service outage may show saved results with an explicit stale notice. Authentication and ownership failures remain errors.

### Removal and cutover

- Student removes the Student CLI, exports, packaged artifacts, compatibility aliases and Host-address setup instructions.
- Student removes extra model course reviews, independent grading, mastery estimates, daily plans, manual answer synchronization/completion, printable worksheets and their dedicated tools, UI, schemas, tests and bundled curriculum.
- Student removes Student learning backup and restore operations. On first cutover, delete old learning records and backups while preserving imported textbook metadata, originals, Markdown and indexes. New courses and results survive subsequent restarts.
- Student retains the compact study skill and official OpenMAIC integration. Remove extra website skill copies, references, bundled textbooks and obsolete learning-file readers.
- Student retains textbook import, proofreading and interrupted-edit recovery. These maintain source materials and are separate from learning backup/restore.

## Alternatives considered

**Require a CLI and manually configured Host.** Rejected because course generation already has an authorized native tool and the user should not manage connection details.

**Put all materials in the generation requirement.** Rejected because textbook text consumes instruction space and local image paths are inaccessible to the provider. Upload selected text and page images.

**Retain independent review, grading and daily planning.** Rejected for this delivery: they add separate workflows and disputed derived results. OpenMAIC owns teaching and grading; Student preserves actual returned facts.

## Verification

- The real classroom for pages 1–4 of “Little Tadpoles Look for Their Mother” generated 10 scenes with Markdown and page-image attachments. Four acceptance answers and official scores remained readable after restarting the isolated Host; the original classroom reopened. These are test answers, not the child’s assessment.
- The 186-test suite covers missing profiles, no results, ungraded answers, delayed/corrected grades, repeated questions, upload failures, explicit refusals, unknown outcomes, ownership checks and one-time cleanup. It verifies preserved textbook bytes, external symlink targets and new records after restart.
- Type checking, clean Host/Client builds and isolated packed installation pass. The installed package has no retired CLI or file-operation export. Windows and mobile clients are not verified.

## Consequences

Teaching quality and score correctness depend on OpenMAIC and its models. Generation requests can consume provider credits. An unknown submission may require provider-side investigation. Cutover deletes old learning history and backups; it does not offer in-place downgrade. Classrooms open in a new tab of the current browser. Users handle sign-in and account consistency; generation and result reads still verify the original configured account.
