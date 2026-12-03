# Agent Note: Student record integrity and review requirements

Status: proposed

English | [中文](2026-12-02-student-record-integrity.zh.md)

## Problem

Student must preserve learner responses when assessment fails and keep related learning records consistent across retries and interrupted operations. Moving records to a database alone does not establish these guarantees.

Direct model edits to formal files cannot guarantee atomic related writes or preserve original responses before assessment. The implemented interactive-course path uses Host-owned SQLite operations; this proposal retains the broader historical cleanup and evidence requirements. Local-question authoring references describe compatibility behavior, not the current course entry.

## Proposal

These requirements define implementation and acceptance; the product-flow decision records delivered scope and verification limits. The [library-to-sidebar design](../../implemented/architecture/2026-12-02-student-content-learning.md) owns the product flow and removes daily planning from the new path. SQLite scope follows content generation and learning activities, not daily scheduling.

1. Record reliability is the primary acceptance target. Retrying a request must not duplicate records or rewards. An interruption must not leave a partially applied set of related records. Assessment failure must not discard the original learner response. A completed storage migration alone does not satisfy acceptance.
2. One running Host owns persistence for a learning archive. Phones and computers access that Host. The first version does not support independent offline edits on multiple devices followed by automatic merging.
3. Failed or unavailable review prevents publication of new questions and acceptance of official assessments. Original responses remain saved, and previously approved content remains accessible. Assessments awaiting review do not contribute to mastery or reward calculations.
4. Agents submit teaching content and business intent. The Host executes official writes, generates identities, maintains relationships, and handles retries and version conflicts. The CLI and UI call the same business operations; agents do not maintain official JSON or database fields. Natural-language entry remains available.
5. SQLite stores identity and settings, generation records, content indexes, activities, question snapshots, original responses, assessments, review associations and synchronization checkpoints. Old plans retain only the historical associations needed for compatibility; new learning does not create daily plans. Textbook Markdown, images, audio and video remain files. The change must include migration, backup and recovery capabilities and be verified through actual business operations.
6. Review receipts are reusable only while the reviewed content and applicable review rules remain unchanged. Changes to question wording, answer criteria, cited material, or a reviewed response or assessment invalidate the affected receipt. An unrelated display-title change does not require question review. The Host reads and verifies the actual material rather than trusting an agent-supplied summary.
7. Migration carries forward usable historical questions, original responses, assessments and their existing eligibility for learning calculations. Missing newly introduced review receipts alone do not invalidate old records or require retrospective review. Optional missing facts remain unknown without creating a parent verification task. Unrecoverable incomplete entries with no usable learning evidence may be removed from active records after backup, with dependent references handled together and a cleanup summary retained. Temporary assessment or review failure is not a reason to delete a newly saved response. New publication and assessment changes follow the review requirements above; imported history must not be labelled as newly reviewed.

### Existing decision ownership

This proposal partially replaces the direct-file-write direction in the [learning flow proposal](2026-11-12-student-learning-flow-architecture.md) and its continuation in the [OpenMAIC learning loop proposal](../feature/2026-11-22-student-openmaic-learning-loop.md). This proposal owns historical record migration and cleanup. Teaching order and delivery scope follow the [library-to-sidebar design](../../implemented/architecture/2026-12-02-student-content-learning.md); compatible evidence, assistance and actual-answer-date requirements remain applicable. Keep both proposals active and cross-linked; this proposal does not describe a completed replacement.

The [read path decision](../../implemented/simplification/2026-10-25-student-read-path.md) still owns shared mastery derivation, and the [Student overhaul decision](../../implemented/feature/2026-10-30-student-overhaul.md) still owns its learning and review behavior. Neither implemented record is fully superseded or eligible for archival by this proposal.

### Implementation scope

The [library-to-sidebar design](../../implemented/architecture/2026-12-02-student-content-learning.md) specifies write operations, activity and response binding, background recovery, sandbox enforcement, and migration with writes stopped. The interactive-course operations are implemented; legacy cleanup and production migration remain separate work. These requirements do not create a parent approval checklist. Selecting SQLite does not itself authorize a production migration or prove operating-system isolation.

## Alternatives considered

**Use database migration as the completion criterion.** Rejected because a new storage format can preserve duplicate submissions, partial business operations and unreviewed assessments. Acceptance must exercise the learning operations.

**Allow independent offline writes on every device.** Deferred because merging conflicting learning histories adds ownership and conflict rules beyond the first version. Access through one Host trades offline editing for a single persistence owner.

**Publish questions or accept assessments when review is unavailable.** Rejected because a temporary review failure would admit unverified results into learning progress. Waiting preserves original responses without treating pending assessments as accepted evidence.

**Keep agents responsible for official record editing.** Rejected because the same business rules would still depend on agents maintaining identities, relationships and recovery across files. Shared Host operations retain natural-language intent while making persistence a program responsibility.

**Retain core learning records as files.** Not selected for the redesign. SQLite will hold the related core records while textbooks and media remain files; this incurs migration and recovery work to support the accepted consistency requirements.

**Repeat review after every file change.** Rejected because unrelated edits do not change the reviewed question or assessment. Reuse depends on the effective reviewed content and applicable rules, with the Host checking actual sources.

**Require retrospective review of all historical records or keep every incomplete entry pending verification.** Rejected because storage migration should not create a family data-cleaning workload or invalidate usable history solely for lacking a new receipt. Carry forward usable records under their existing eligibility, leave optional facts unknown, and allow backed-up cleanup of unusable fragments. This does not certify that imported history passed the new review process.

## Acceptance criteria

- Repeated submission creates no duplicate learner response or reward.
- An interrupted operation leaves a complete committed result or no partial related changes; an assessment interruption preserves the saved original response.
- Phone and computer requests use the same Host for archive persistence; independent offline merging is outside the first release.
- Review rejection or unavailability prevents new question publication and official assessment acceptance while preserving original responses and access to approved content.
- Pending assessments do not affect mastery or rewards.
- CLI and UI business operations enforce the same identities, relationships, retry behavior and version-conflict rules through the Host.
- Core records are stored in SQLite and textbook/media files remain available; migration, backup and recovery preserve their associations.
- An unrelated display-title edit permits receipt reuse; a change to reviewed content, source material or applicable review rules prevents reuse of the affected receipt.
- Usable historical records retain their results and existing calculation eligibility without requiring new review receipts; no new review approval is fabricated.
- Optional missing facts create no mandatory parent verification tasks. Unusable incomplete entries can be removed after backup without leaving broken references; a cleanup summary identifies what was removed.

These are required checks, not executed verification results. Recovery and access enforcement must be demonstrated during implementation, with the interactive-course path exercised in real DSH.

## Risks

The Host is required for shared writes. Review outages can delay new questions and official feedback. Review does not guarantee teaching correctness, and a persistence owner alone does not prevent an agent with unrestricted filesystem or shell access from changing stored data.

SQLite introduces a storage transition and recovery obligations. Carrying forward historical eligibility also carries forward possible historical errors. Cleanup may change learning totals, so removed records must remain recoverable from backup and the cleanup summary must explain the change.
