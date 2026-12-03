---
description: "Student ownership: textbook selection, interactive courses, Host writes and original learning evidence."
---

# Student learning

English | [中文](student.zh.md)

## Summary

Select a textbook chapter or unit in the library, generate an interactive course, and continue its original classroom from the learning sidebar. The Host retains original answers and reviewed assessments; browsing, successful generation and playback completion do not establish mastery. This page defines component ownership; see the [package reference](../../plugins/dsh-student/packages/winterhuan/student/README.md) for usage and configuration.

## Table of Contents

- [Ownership](#ownership)
- [Materials and learning evidence](#evidence)
- [Storage and recovery](#storage)
- [Related contracts](#related)
- [Dev Note](#dev-note)

<a id="ownership"></a>
## Ownership

| Part | Responsibility |
| --- | --- |
| Knowledge library | Preserve confirmed textbooks, catalog and sources; submit the selected chapter or unit. |
| Student skill | Read accepted requests and textbook snapshots, author teaching drafts, and invoke business operations. |
| Host | Assign identities, associate courses and activities, review content, and save original answers and effective grades. |
| SQLite | Commit related core records atomically, reject version conflicts, and support backup and restoration. |
| OpenMAIC | Generate and play classrooms; provide original submissions and official review records. |

DSH owns workspaces, native sessions, models and authorization. Student uses existing presets, Slots, tools and Remote without a second conversation runtime. CLI and Client save formal records through the same authorized Host operations; models submit drafts. The primary flow creates no daily plans and has no standalone problem-learning entry.

<a id="evidence"></a>
## Materials and learning evidence

The Host saves generation requests and selected textbook snapshots before model execution. It reviews teaching plans and actual generated content before publication; receipts bind exact content and policy. Changed questions require fresh review and cannot borrow another course's receipt.

Classroom submissions bind the original learner, term, course and question. Synchronization saves immutable answers and capture positions before reviewing assessments. Interruptions resume the same request; grading changes preserve original answers and official history. Source changes or review failures retain unassessed state. Unknown assistance and actual answer dates are neither invented nor turned into mandatory parent backfilling tasks.

Usable historical records keep their results without requiring new receipts. Mastery, review and rewards retain existing evidence rules; content review is not capability evidence. New classrooms keep separate original-session associations. Chat navigation, help and model examples do not become answers.

<a id="storage"></a>
## Storage and recovery

One Host owns each workspace learning database; devices access that Host without independent offline merge. SQLite stays outside normal learning Agent writable roots, while textbooks, images and media remain workspace files. Protection applies to normal sandbox policy, not owner escalation or unrestricted programs.

Migration validates a format-2 snapshot and preserves original-byte backups before atomic cutover. Old JSON is not dual-written; format 1 requires prior conversion. Restore adds missing records, preserves newer content and reports conflicts. Old backups cannot overwrite post-cutover answers. The package reference owns detailed layouts, operations and limits.

<a id="related"></a>
## Related contracts

The [course design](../../.agents/notes/implemented/architecture/2026-12-02-student-content-learning.md) and [record integrity proposal](../../.agents/notes/proposed/architecture/2026-12-02-student-record-integrity.md) record decisions and acceptance boundaries. [Skill Viewer](skill-viewer.md) displays installed skills and references.

<a id="dev-note"></a>
## Dev Note

None.
