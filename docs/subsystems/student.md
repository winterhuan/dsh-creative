---
description: "Student ownership: textbooks, mistakes, interactive courses, Host writes and original learning evidence."
---

# Student learning

English | [中文](student.zh.md)

## Summary

Select a textbook chapter or unit in the library, generate an interactive course, and continue its original classroom from the learning workbench. A personal profile collects actual-answer evidence and offers focused practice. The Host saves official questions, answers, feedback and grades without independent grading or mastery calculations. This page defines component ownership; see the [package reference](../../plugins/dsh-study/README.md) for usage and configuration.

## Table of Contents

- [Ownership](#ownership)
- [Materials and learning evidence](#evidence)
- [Storage and cutover](#storage)
- [Related contracts](#related)
- [Dev Note](#dev-note)

<a id="ownership"></a>
## Ownership

| Part | Responsibility |
| --- | --- |
| Knowledge library | Retain confirmed textbooks, directories and sources; display subject notebooks and maintain textbook links, and submit selected lessons or units. |
| Synchronized practice | Retain workbook pages, lesson links, learner attempts and reviewed outcomes; publish confirmed mistakes with their workbook source. |
| Exams and quizzes | Create editable Study papers, online and paper attempts, reviewed results and correction history. |
| Phone | Retain textbook and mistake sources, offline edits and paper-attempt photos until the paired Host acknowledges synchronization. |
| Student skill | Check admitted material and invoke course generation or retry the same record. |
| Host | Validate current textbook sources and scoring rules, own paper and attempt mutations, authorize scoped Phone uploads, and save parent-confirmed results. |
| SQLite | Save textbook and workbook metadata, courses, Study papers, attempts, corrections, confirmed mistake projections, results and explicit profile edits; reject stale revisions. |
| Learning profile | Aggregate authorized native answers, cached classroom results and confirmed Study attempts, keep tutor judgments separate from grades and recommend practice from known evidence. |
| OpenMAIC | Generate and play classrooms; provide original submissions and official grading. |

DSH owns workspaces, native sessions, models and authorization. Student uses existing presets, slots, tools and Remote services. The model invokes `openmaic_generate`; the UI opens classrooms and reads results through the authorized Host. Conversational tutoring uses the current native session.

Textbook uploads persist parsing requests with their originals. Page parsing runs independently of whole-book processing; whole-book jobs remain serial per learning workspace to protect the shared review budget. Textbook parsing, directory generation and mistake recognition run in restricted native DSH sessions from an isolated task directory, without creating a background workspace. Task records are scoped to the source learning workspace, and DSH persists their native inputs and outputs. Startup cleanup removes legacy task workspaces. See the [Study package reference](../../plugins/dsh-study/README.md) for concurrency, retries and history access.

Uploads with all expected pages proceed through automatic source review, bounded correction and knowledge publication. Temporary failures retry after a durable delay; completed reviews and candidates are reused. Manual edits remain protected, and exhausted repairs stay visible. Defaults, cost limits and the Jev proxy check are documented in the [textbook workflow](../../plugins/dsh-study/README.md).

[Study fork ownership](../../.agents/notes/implemented/architecture/2026-12-04-study-openmaic-fork.md) defines the single-package integration and stable Student identities.

<a id="evidence"></a>
## Materials and learning evidence

The Host saves the request, selected text, page images and demonstration audio identities before model execution. Textbook and original audio uploads are separate from teaching instructions; user requirements are retained when the agent adds instructions. OpenMAIC owns classroom design and display. No additional Student draft or course-review step is required.

Classroom results bind the original account, learner, term and course. Reads save questions, raw answers and official feedback by response identity. Ungraded answers and no submissions have separate displays. Repeated reads preserve original answers; temporary service failures can show saved results.

Study papers remain editable. Attempts retain their answer slots and maximum points; changed question revisions require parent review before automatic scoring. Online answers and paper transcriptions share the same scoring rules, but a parent must review every answer before confirmation. Confirmed Study results remain separate from OpenMAIC grades; corrections update the current attempt and its mistake links while preserving correction history. The [exams and quizzes specification](../../plugins/dsh-study/docs/exams-spec.md) defines the Phone return and review states.

The learning profile tracks classrooms and textbook lessons separately. Ready classrooms appear on Today. Opening starts progress and completed classrooms remain available for review. The workbench uses unfinished tasks, textbook progress and review evidence for suggestions. The course list retains the original classroom and official results. Opening a classroom leaves completion unchanged. Synchronized practice includes lesson-based practice and imported workbook pages. Workbook recognition and organization produce editable material; a parent reviews the transcription and judgment before a completed attempt is saved. Unanswered items remain unattempted and do not become mistakes. Confirmed wrong workbook answers publish a mistake projection with a stable link to the workbook page and attempt. Mistake recognition for photo intakes also produces candidates for human confirmation. The mistake notebook aggregates confirmed records from these sources without replacing their source facts; textbook links do not generate courses or mastery results. See the [workbook workflow](../../plugins/dsh-study/docs/workbooks-spec.md) and [Study package reference](../../plugins/dsh-study/README.md) for product details.

The lesson, listening and mistake buttons submit selected material to the current native conversation. The bundled OpenMAIC teaching skill guides the tutor and displays aids. The learner shares answers in the conversation. The Host keeps reviewed audio timing with the recording. See [conversational tutoring](../../.agents/notes/implemented/feature/2026-12-09-student-openmaic-conversation.md).

The [learning profile specification](../../plugins/dsh-study/docs/learning-profile-spec.md) defines evidence states and practice eligibility. Its Remote service checks each source session and derives states without model calls. Tutor assessments can refer only to actual submissions; parent observations never become answer evidence. Direct-practice requests carry source identity and the learner's answer, while the Host rebuilds the question and deterministic check from current materials before saving; the Client cannot supply grading rules. Exact retries return the saved receipt before re-reading source material. Missing help or source information stays unknown. Profile fields and assessments use protected Host storage, while original answers remain in native sessions.

<a id="storage"></a>
## Storage and cutover

One Host owns the workspace database; multiple clients access that Host. Phone mistakes support offline confirmation and queued synchronization, with human review of version conflicts. Classroom results do not support independent offline editing. SQLite stays outside normal Agent writable roots; textbook images, text and media remain workspace files. These controls apply to the normal sandbox, not privileged machine owners.

Phone paper photos stay in its private offline queue until the paired Host acknowledges them. The pairing grant scopes uploads to one workspace; classroom results and Study scoring remain Host-owned.

Mistakes retain only current content, necessary source photos and textbook links, without revision archives or a recycle bin. Pairing in textbook management grants access to both textbooks and mistakes in the selected workspace. Existing textbook pairings require a new grant for mistake access; see the [mistake reference](../../plugins/dsh-study/README.md).

On first startup, cutover removes superseded `.study` work artifacts and the Student record-store backup directory. The Host migrates supported schema versions 2 through 5 to v6 in one transaction and retains supported learning records. Back up the database and workspace-owned textbook files before upgrading. Student has no in-app backup or restore flow; see the package and storage references for exact scope.

<a id="related"></a>
## Related contracts

See [interactive course delivery and acceptance](../../.agents/notes/implemented/architecture/2026-11-12-student-learning-flow-architecture.md#interactive-course) for the shipped workflow and its end-to-end verification.

The [exams and quizzes specification](../../plugins/dsh-study/docs/exams-spec.md) defines editable papers, online answers, Phone photo return, parent confirmation and the resulting mistake and learning evidence.

The [course design](../../.agents/notes/implemented/architecture/2026-11-12-student-learning-flow-architecture.md) and [record integrity](../../.agents/notes/implemented/architecture/2026-12-02-student-record-integrity.md) record decisions and acceptance boundaries. [Skill Viewer](skill-viewer.md) displays installed skills and references.

<a id="dev-note"></a>
## Dev Note

None.
