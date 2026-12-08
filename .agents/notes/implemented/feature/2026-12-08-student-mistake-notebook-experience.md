# Agent Note: Student mistake notebook experience and existing record completion

Status: implemented

English | [中文](2026-12-08-student-mistake-notebook-experience.zh.md)

## Problem

A subject notebook needs to make collected questions easy to find, including questions whose diagrams and handwriting cannot be understood from text alone. Intake, unreviewed candidates and missing textbook links represent different unfinished work. Treating them as one pending count hides what can be completed and risks removing unique source material.

## Decision

The selected A design uses a subject shelf as the normal entry. Intake completes review and association checks as early as its evidence permits. Existing records are processed through authorized Host commands, with before/after counts and original-photo hashes; a UI upgrade itself does not rewrite learner records.

### Browse and review

Desktop keeps subject navigation, query, filters and list position behind the shared detail dialog. Phone keeps its subject covers and list position. Collected questions are primary; a compact reminder opens unfinished intake. Counts distinguish intake, candidates and collected questions. An unlinked question can be collected with a specific reason and remains discoverable through the unlinked filter.

Rows fetch bounded previews near the viewport and share each photo resource. Details expose every stored region, including multiple regions on one photo, and offer full-image context and zoom. Editing uses the same orientation and coordinates; desktop also provides numeric region inputs. No crop replaces the original or becomes another authoritative learning record.

Review uses two steps: check question, student answer, marking and sources; then check textbook associations. Reference answers are optional. Confirmation requires a nonempty stem, a definite marking and at least one source. An unavailable catalog preserves existing links without declaring them valid or changed; known changed links must be removed or replaced. Subject corrections in textbook management preserve whole-book confirmation when the expected page count is unchanged.

Actions remain in the dialog or screen footer. Validation identifies the relevant input. Canceling an unchanged form returns directly; discarding changes requires a visible confirmation. Save failures retain the edit, duplicate submits are blocked, and revision conflicts require an explicit choice. Consecutive review includes only selected candidates from the current intake, skips candidates already collected or removed, and offers completion checks after the final save.

### Intake completion and empty cleanup

The first successfully saved phone photo creates a new intake. Canceling camera or album selection leaves no empty record. Existing empty intake has a dedicated cleanup action. The user confirms that no phone photos remain to upload; Phone checks both local and synchronized content, and the Host checks absence of photos and questions inside the revision-checked write transaction. A concurrent addition rejects cleanup; retries retain their deletion receipt.

Finishing intake requires recognition to stop and every candidate to be reviewed or explicitly removed. Confirmation retains collected questions and all referenced originals, removing only unreferenced photos. Missing textbook content alone does not block completion when its reason is recorded. An unclear marking or missing unique source remains unfinished. Removal is permanent; the existing latest-value and synchronization model does not add revision archives or a recycle bin.

### Loading and storage

First load does not claim an empty library before success. Refresh failure retains usable content and exposes retry. Text remains independent of images and textbook choices; inactive knowledge tabs pause resource subscriptions. Phone distinguishes local-only edits, pending synchronization, acknowledged data and conflicts.

Host previews use the original read authorization, intake/photo identity and observed SHA-256. They verify current original bytes even on cache hits, normalize orientation and bound dimensions, bytes and cache entries. Removed sources are evicted and cannot be read through a stale address. Phone decodes away from the UI thread into a bounded memory cache. Original files and the protected record database remain the only learning-data authorities.

The [record integrity decision](../architecture/2026-12-02-student-record-integrity.md) owns Host and persistence boundaries. The [Study integration decision](../architecture/2026-12-04-study-openmaic-fork.md) owns package integration. Neither is superseded. Source owners are the [Study view](../../../../plugins/dsh-study/src/student/client/mistakes-view.tsx), [source viewer](../../../../plugins/dsh-study/src/student/client/mistakes-source.tsx), [Host store](../../../../plugins/dsh-study/src/student/mistakes/store.ts) and [Phone screen](../../../../phone/app/src/main/java/cn/winter/student/MistakeScreen.kt).

## Alternatives considered

**A processing desk as the home screen.** It favors bulk cleanup, while normal use starts with finding collected questions by subject. The shelf remains primary and intake gets its own review flow.

**Only spacing and button changes.** They do not solve diagram recognition, source context, ambiguous loading or incomplete intake. These connected behaviors share the implementation scope.

**Identical cover grids on both devices.** Phone covers aid browsing; desktop needs space for search and source comparison. Both share terminology and state semantics while retaining platform controls.

**Review schedules, mastery scores and generated exercises.** These need independent learning evidence and assessment decisions. They do not resolve intake correctness and remain outside this change.

## Consequences

Early review makes intake completion explicit without inventing textbook links or interpreting collection as mastery. Full originals remain necessary because a crop may hide context. Preview work adds bounded image processing and memory; it must not delay readable text or revive repeated full-catalog scans. Footer layout and focus remain sensitive to narrow screens, large fonts and the Android keyboard.

Existing record completion preserves uncertain handwriting, human corrections and source hashes. Matching by keyword alone is insufficient: each association needs relevant confirmed textbook content. A missing target retains a concrete reason instead of a fabricated link. Private processing reports and learner images remain local; shared visual evidence uses synthetic material.

## Verification

Host and client tests cover empty cleanup and concurrent additions, retry receipts, unreviewed-intake protection, bounded/stale previews, retained content on failure, unavailable catalogs, multiple regions, edit conflicts and intake-scoped queues. Android instrumentation covers canceled first capture, invalid first-photo rollback, cleanup protection, offline confirmation and Activity recreation. Browser checks run the built plugin in a separate real DSH profile. Physical-phone camera behavior and vendor background scheduling remain outside emulator evidence; these limits also apply to release acceptance.
