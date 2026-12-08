---
description: "Student ownership: textbooks, mistakes, interactive courses, Host writes and original learning evidence."
---

# Student learning

English | [中文](student.zh.md)

## Summary

Select a textbook chapter or unit in the library, generate an interactive course, and continue its original classroom from the learning sidebar. The Host saves official questions, answers, feedback and grades without independent grading or mastery calculations. This page defines component ownership; see the [package reference](../../plugins/dsh-study/README.md) for usage and configuration.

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
| Phone | Retain source photos, current edits and pending synchronization; request Host collection after human confirmation. |
| Student skill | Check admitted material and invoke course generation or retry the same record. |
| Host | Retain generation identity, upload text and page images, and save official results. |
| SQLite | Save textbook metadata, courses and results; reject version conflicts. |
| OpenMAIC | Generate and play classrooms; provide original submissions and official grading. |

DSH owns workspaces, native sessions, models and authorization. Student uses existing presets, slots, tools and Remote services. The model invokes `openmaic_generate`; the UI opens classrooms and reads results through the authorized Host. Short activities use the current conversation; no daily plan or separate tutoring Agent is created.

Textbook uploads persist parsing requests together with originals. The computer continues independently with up to three concurrent pages per workspace; retries of the same request do not repeat parsing. Page parsing runs independently of whole-book processing; whole-book jobs remain serial within a workspace to preserve the shared review budget. Textbook parsing, knowledge generation and mistake recognition use restricted native DSH Agents in a separate background project and retain their sessions. Import and mistake views open records in the existing conversation and trace pages without adding a sidebar; textbooks and mistakes stay in their source workspace. Earlier import sessions are archived; opening one restores it, and it can be archived again. Restored task Agents cannot execute models or tools; DSH retains their inputs and outputs independently of mistake cleanup.

Uploads with all expected pages proceed through automatic source review, bounded correction and knowledge publication. Temporary failures retry after a durable delay; completed reviews and candidates are reused. Manual edits remain protected, and exhausted repairs stay visible. Defaults, cost limits and the Jev proxy check are documented in the [textbook workflow](../../plugins/dsh-study/README.md).

[Study fork ownership](../../.agents/notes/implemented/architecture/2026-12-04-study-openmaic-fork.md) defines the single-package integration and stable Student identities.

<a id="evidence"></a>
## Materials and learning evidence

The Host saves the request, selected text, page images and demonstration audio identities before model execution. Textbook and original audio uploads are separate from teaching instructions; user requirements are retained when the agent adds instructions. OpenMAIC owns classroom design and display. No additional Student draft or course-review step is required.

Classroom results bind the original account, learner, term and course. Reads save questions, raw answers and official feedback by response identity. Ungraded answers and no submissions have separate displays. Repeated reads preserve original answers; temporary service failures can show saved results.

The course flow provides no independent grading, mastery, daily planning, manual synchronization or completion steps. The course list reopens the original classroom. Mistake recognition reads all photos in one intake as a single paper, joins cross-page context and retains multiple source regions. It produces candidates for human confirmation; textbook links do not generate courses or mastery results.

Short activities retain source versions, checkpoints and independent attempts in protected Host records. Their answer messages and tutoring feedback stay in the current native conversation; the model cannot submit learner answers or parent confirmation. Reviewed audio segments and optional practice use retained evidence. Official classroom grades remain separate. See [direct learning](../../.agents/notes/implemented/feature/2026-12-08-student-learning-phase-one-spec.md) and [answer cards and audio](../../.agents/notes/implemented/feature/2026-12-08-student-learning-phase-two-spec.md) for the decisions.

<a id="storage"></a>
## Storage and cutover

One Host owns the workspace database; multiple clients access that Host. Phone mistakes support offline confirmation and queued synchronization, with human review of version conflicts. Classroom results do not support independent offline editing. SQLite stays outside normal Agent writable roots; textbook images, text and media remain workspace files. These controls apply to the normal sandbox, not privileged machine owners.

Mistakes retain only current content, necessary source photos and textbook links, without revision archives or a recycle bin. Pairing in textbook management grants access to both textbooks and mistakes in the selected workspace. Existing textbook pairings require a new grant for mistake access; see the [mistake reference](../../plugins/dsh-study/README.md).

On first use, the Host retains imported textbooks, directories, text and page images, and removes old learning records and learning backups once. The cutover marker preserves new courses and results on later starts. Student offers no backup or restore entry; the package and storage guides define the exact scope.

<a id="related"></a>
## Related contracts

See [interactive course delivery and acceptance](../../.agents/notes/implemented/architecture/2026-11-12-student-learning-flow-architecture.md#interactive-course) for the shipped workflow and its end-to-end verification.

The [course design](../../.agents/notes/implemented/architecture/2026-11-12-student-learning-flow-architecture.md) and [record integrity](../../.agents/notes/implemented/architecture/2026-12-02-student-record-integrity.md) record decisions and acceptance boundaries. [Skill Viewer](skill-viewer.md) displays installed skills and references.

<a id="dev-note"></a>
## Dev Note

None.
