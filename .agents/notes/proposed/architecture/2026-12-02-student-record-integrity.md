# Agent Note: Student record integrity and review requirements

Status: proposed

English | [中文](2026-12-02-student-record-integrity.zh.md)

## Problem

Student must preserve learner responses when assessment fails and keep related learning records consistent across retries and interrupted operations. Moving records to a database alone does not establish these guarantees.

Direct model edits to formal files cannot guarantee atomic related writes or preserve original responses before assessment. The implemented interactive-course path uses Host-owned SQLite operations; this proposal retains the evidence requirements. Local-question authoring references describe compatibility behavior, not the current course entry.

## Proposal

These requirements define implementation and acceptance; the product-flow decision records delivered scope and verification limits. The [library-to-sidebar design](../../implemented/architecture/2026-12-02-student-content-learning.md) owns the product flow and removes daily planning from the new path. SQLite scope follows content generation and learning activities, not daily scheduling.

1. Record reliability is the primary acceptance target. Retrying a request must not duplicate records or rewards. An interruption must not leave a partially applied set of related records. Assessment failure must not discard the original learner response. Switching storage alone does not satisfy acceptance.
2. One running Host owns persistence for a learning archive. Phones and computers access that Host. The first version does not support independent offline edits on multiple devices followed by automatic merging.
3. Failed or unavailable review prevents publication of new questions and acceptance of official assessments. Original responses remain saved, and previously approved content remains accessible. Assessments awaiting review do not contribute to mastery or reward calculations.
4. Agents submit teaching content and business intent. The Host executes official writes, generates identities, maintains relationships, and handles retries and version conflicts. The CLI and UI call the same business operations; agents do not maintain official JSON or database fields. Natural-language entry remains available.
5. SQLite stores identity and settings, generation records, content indexes, activities, question snapshots, original responses, assessments, review associations and synchronization checkpoints. New learning does not create daily plans. Textbook Markdown, images, audio and video remain files. The change must include backup and recovery capabilities and be verified through actual business operations.
6. Review receipts are reusable only while the reviewed content and applicable review rules remain unchanged. Changes to question wording, answer criteria, cited material, or a reviewed response or assessment invalidate the affected receipt. An unrelated display-title change does not require question review. The Host reads and verifies the actual material rather than trusting an agent-supplied summary.
7. Student starts from an empty v2 database. No earlier Student records are in use, so none are imported; an earlier database is refused unchanged. Temporary assessment or review failure is not a reason to delete a newly saved response.

### Storage from phone capture to learning results

The Host creates each workspace database from the [v2 schema](../../../../plugins/dsh-student/docs/storage-v2.md), which defines all 22 tables, result views, foreign keys, triggers and Host responsibilities; its SQL is the authoritative column definition. One workspace serves one learner with one provider account. Each textbook page retains one confirmed Markdown file, replaced on correction without keeping earlier text. The table below summarizes the core relationships rather than the complete physical schema.

| Table | One row represents | Relationships and constraints |
| --- | --- | --- |
| `books`, `pages` | A textbook and a logical page | A page belongs to a book. Keep its stable phone-generated ID, position, original image path and SHA-256, exclusion and duplicate markers. Different positions can show the same image. |
| `pages`, `page_assets` | A page's current confirmed text and illustrations | The page references one Markdown file and its confirmation time; assets belong directly to the page. Confirmation replaces the existing text and illustration links. Temporary parser output is not textbook history. |
| `chapters`, `chapter_pages` | A textbook chapter and a page in its current directory entry | Identify chapters by book ID and stable chapter ID. Preserve verified identities on rebuild. Splits and merges create new IDs and retain the old chapters. Page membership has reading order. |
| `courses` | A generation request and the course it produces | Store request identity, complete teaching input and generation-time settings before generation. Seal the reviewed plan before external submission; freeze published content and classroom snapshots. Explicit regeneration creates another course. |
| `course_chapters` | A chapter covered by a course | Courses and chapters have a many-to-many relationship. Membership records directory revision and position. A course's pages follow from its chapters. Index reverse chapter lookup. |
| `learners` | One learner's profile across terms | Use a stable `learner_id` primary key. An optional `display_name` is for display. Changes to name, grade or term preserve the key. |
| `terms` | One learner's profile and settings for a particular term | Use `term_id` as the primary key and require a `learner_id` foreign key. Store grade and settings for the term. Each new term adds a row. Look up courses, original responses and assessments for a learner through the study attempts in their terms. |
| `course_questions`, `question_sources` | One planned/published question and its Markdown source ranges at generation | Seal wording, options and criteria before external generation. Each source span references a page and records its Markdown digest and length; it is readable only while the current digest matches; bind generated question IDs before publication. |
| `study_attempts`, `source_sessions` | One learner studying a course, and external quiz event streams | A launch intent precedes browser opening; a verified open starts learning. Repeated studies add separate local records while reusing the learner, course and provider account. Each response references its study; one external session can span several studies. |
| `source_records`, `responses`, `assessments` | An original external event, a resolved question answer, and an assessment revision | Preserve unresolved events. Deduplicate by session/event/question. The latest submission and latest assessment determine the question result; pending revisions withdraw old scores. |

**Phone capture.** Reuse original files in private phone storage and the durable Room queue. Offline capture and retries retain the original book, page and request IDs. The Host verifies workspace authorization, file type, size and digest, atomically renames the staged file, registers the page in a transaction, then acknowledges it. Repeating a page ID and digest returns the prior result. A different payload under that ID raises a conflict. Identical images may share a file while page positions remain independent. Reuse the parsing queue and keep unconfirmed output temporary. Confirmation replaces the page's current Markdown and illustration links. Offline corrections carry the observed row revision; a conflict preserves the current text and requires reloading. A temporary recovery copy protects an interrupted replacement and is removed after commit.

**Courses from chapters.** The admission transaction creates the course and records selected chapters; pages follow from the chapter directory, and each question source records its page's Markdown digest and length. A unit expands to the chapters in the directory revision the user saw. A chapter lists distinct courses and distinguishes single-chapter from unit courses. Each course links back to its chapters and current Markdown. Published questions and learning results survive textbook correction; old textbook text is not retained. A changed source digest prevents sealing a stale draft or highlighting old source ranges against corrected text. Reflecting the correction in published teaching requires generating another course.

**Study and results.** Generation, review and browsing create no learning result. Persist a `starting` launch intent before browser work; a verified open sets the start time. Double clicks and recovery reuse the launch identity. Repeating the course creates another local study record and requires no new provider account or session. Retain the selected study at submission; never assign a delayed event to the most recently opened study. Synchronization commits all raw events, resolved answers, pending revisions for official corrections and per-session checkpoints together. Composite foreign keys reject cross-course answers; triggers reject cross-learner answers and splitting one submitted event across studies. Each study counts only its latest submission and latest accepted assessment; pending review cannot fall back to an older score. Completion comes from the study record. Content approval confers no academic result.

**Backup.** Earlier Student records are not migrated. Back up a consistent SQLite snapshot and its referenced originals, current Markdown and figures with their SHA-256 digests. Restore verifies files and database integrity into a new sibling workspace without overwriting the current one. Reclaim abandoned upload files only after ruling out in-flight writes and incomplete recovery.

The SQL constraint tests cover source and learner ownership, photo reuse, replacement of current Markdown metadata, stale draft rejection, sealed teaching, unresolved event retention, checkpoint gaps, duplicate answers, assessment history and separate results for repeated studies using one provider session. Implementation acceptance still requires offline phone uploads, correction conflicts, interrupted file replacement, chapter lookup, opening an older course after correction, repeated study with delayed answer synchronization and complete backup restoration. Review receipts, original events and response-to-study associations belong to the database backup; credentials are reauthorized separately.

### Existing decision ownership

This proposal partially replaces the direct-file-write direction in the [learning flow proposal](2026-11-12-student-learning-flow-architecture.md) and its continuation in the [OpenMAIC learning loop proposal](../feature/2026-11-22-student-openmaic-learning-loop.md). Teaching order and delivery scope follow the [library-to-sidebar design](../../implemented/architecture/2026-12-02-student-content-learning.md); compatible evidence, assistance and actual-answer-date requirements remain applicable. Keep both proposals active and cross-linked; this proposal does not describe a completed replacement.

The [read path decision](../../implemented/simplification/2026-10-25-student-read-path.md) still owns shared mastery derivation, and the [Student overhaul decision](../../implemented/feature/2026-10-30-student-overhaul.md) still owns its learning and review behavior. Neither implemented record is fully superseded or eligible for archival by this proposal.

### Implementation scope

The [library-to-sidebar design](../../implemented/architecture/2026-12-02-student-content-learning.md) specifies write operations, activity and response binding, background recovery and sandbox enforcement. The interactive-course operations run on the v2 tables; earlier records are not migrated. These requirements do not create a parent approval checklist. Selecting SQLite does not prove operating-system isolation.

## Alternatives considered

**Use the storage switch as the completion criterion.** Rejected because a new storage format can preserve duplicate submissions, partial business operations and unreviewed assessments. Acceptance must exercise the learning operations.

**Allow independent offline writes on every device.** Deferred because merging conflicting learning histories adds ownership and conflict rules beyond the first version. Access through one Host trades offline editing for a single persistence owner.

**Publish questions or accept assessments when review is unavailable.** Rejected because a temporary review failure would admit unverified results into learning progress. Waiting preserves original responses without treating pending assessments as accepted evidence.

**Keep agents responsible for official record editing.** Rejected because the same business rules would still depend on agents maintaining identities, relationships and recovery across files. Shared Host operations retain natural-language intent while making persistence a program responsibility.

**Retain core learning records as files.** Not selected for the redesign. SQLite will hold the related core records while textbooks and media remain files; this incurs backup and recovery work to support the accepted consistency requirements.

**Repeat review after every file change.** Rejected because unrelated edits do not change the reviewed question or assessment. Reuse depends on the effective reviewed content and applicable rules, with the Host checking actual sources.

**Migrate earlier Student records.** Rejected because no earlier records are in use. Importing them would require compatibility readers and history that cannot satisfy the new review and ownership rules. Earlier databases are refused unchanged.

## Acceptance criteria

- Repeated submission creates no duplicate learner response or reward.
- An interrupted operation leaves a complete committed result or no partial related changes; an assessment interruption preserves the saved original response.
- Phone and computer requests use the same Host for archive persistence; independent offline merging is outside the first release.
- Review rejection or unavailability prevents new question publication and official assessment acceptance while preserving original responses and access to approved content.
- Pending assessments do not affect mastery or rewards.
- CLI and UI business operations enforce the same identities, relationships, retry behavior and version-conflict rules through the Host.
- Core records are stored in SQLite and textbook/media files remain available; backup and recovery preserve their associations.
- An unrelated display-title edit permits receipt reuse; a change to reviewed content, source material or applicable review rules prevents reuse of the affected receipt.
- An earlier Student database is refused without modification.

These are required checks, not executed verification results. Recovery and access enforcement must be demonstrated during implementation, with the interactive-course path exercised in real DSH.

## Risks

The Host is required for shared writes. Review outages can delay new questions and official feedback. Review does not guarantee teaching correctness, and a persistence owner alone does not prevent an agent with unrestricted filesystem or shell access from changing stored data.

SQLite introduces backup and recovery obligations. Refusing earlier databases means any earlier Student data found later needs a separate import decision.
