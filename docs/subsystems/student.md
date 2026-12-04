---
description: "Student ownership: textbook selection, interactive courses, Host writes and original learning evidence."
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
| Knowledge library | Retain confirmed textbooks, directories and sources; submit selected lessons or units. |
| Student skill | Check admitted material and invoke course generation or retry the same record. |
| Host | Retain generation identity, upload text and page images, and save official results. |
| SQLite | Save textbook metadata, courses and results; reject version conflicts. |
| OpenMAIC | Generate and play classrooms; provide original submissions and official grading. |

DSH owns workspaces, native sessions, models and authorization. Student uses existing presets, slots, tools and Remote services. The model invokes `openmaic_generate`; the UI opens classrooms and reads results through the authorized Host. No daily-plan or separate problem-study flow is created.

[Study fork ownership](../../.agents/notes/implemented/architecture/2026-12-04-study-openmaic-fork.md) defines the single-package integration and stable Student identities.

<a id="evidence"></a>
## Materials and learning evidence

The Host saves the request, selected text and page images before model execution. Material uploads are separate from teaching instructions; user requirements are retained when the agent adds instructions. OpenMAIC owns classroom design and display. No additional Student draft or course-review step is required.

Classroom results bind the original account, learner, term and course. Reads save questions, raw answers and official feedback by response identity. Ungraded answers and no submissions have separate displays. Repeated reads preserve original answers; temporary service failures can show saved results.

Student provides no independent grading, mastery, daily planning, manual synchronization or completion workflow. The course list reopens the original classroom.

<a id="storage"></a>
## Storage and cutover

One Host owns the workspace database; multiple clients access that Host. Independent offline edits are unsupported. SQLite stays outside normal Agent writable roots; textbook images, text and media remain workspace files. These controls apply to the normal sandbox, not privileged machine owners.

On first use, the Host retains imported textbooks, directories, text and page images, and removes old learning records and learning backups once. The cutover marker preserves new courses and results on later starts. Student offers no backup or restore entry; the package and storage guides define the exact scope.

<a id="related"></a>
## Related contracts

See [interactive course delivery and acceptance](../../.agents/notes/implemented/architecture/2026-11-12-student-learning-flow-architecture.md#interactive-course) for the shipped workflow and its end-to-end verification.

The [course design](../../.agents/notes/implemented/architecture/2026-11-12-student-learning-flow-architecture.md) and [record integrity](../../.agents/notes/implemented/architecture/2026-12-02-student-record-integrity.md) record decisions and acceptance boundaries. [Skill Viewer](skill-viewer.md) displays installed skills and references.

<a id="dev-note"></a>
## Dev Note

None.
