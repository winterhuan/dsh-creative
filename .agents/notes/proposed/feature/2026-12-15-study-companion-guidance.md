# Agent Note: Study companion presentation and learning guidance

Status: proposed

English | [中文](2026-12-15-study-companion-guidance.zh.md)

## Problem

Returning learners need to know where they stopped and what to do next. The [learning companion](../../../../plugins/dsh-study/docs/learning-companion-spec.md) already has four characters, six expressive states, speech and resume actions, but the primary action shares a window with preferences.

In a real Windows Student client, the expanded bottom-right panel on the Chinese onboarding screen measured 352 × 266 CSS pixels with 12 controls, including the clickable character. At 1908 × 944 it covered the right side of the library, notebooks and exams buttons. At 390 × 844 it was still 352 pixels wide. These are two observations, not dimensions for every layout.

The Study `0.5.49` guide receives only sentence numbers for listening and recitation. It cannot name the lesson and always prefers listening, even when recitation is more recent. When the bubble offers to resume, Read guidance can play the previous tutor reply. The recording signal changes the pose without also blocking automatic speech.

## Proposal

**The companion points to the next step. Practice and assessment stay in their original surfaces.** For a learner who stopped at sentence 4 of At the Park, say “Let's listen from sentence 4” and offer just Resume listening. Once inside the listening exercise, make room for the source audio, recording and submission. Show only “I'm listening” while recording. Acknowledge successful submission without predicting correctness.

### P0: Make room for learning

| Presentation | When | What the learner sees |
| --- | --- | --- |
| Embedded | Automatic docking with the workbench home visible | Put the character, task and action on the matching Continue learning row. Reuse the onboarding section on first use instead of duplicating its button. |
| Compact | Closed workbench, narrow viewport, typing or manual collapse | A roughly 48-pixel avatar opens the suggestion. Keep Stop accessible during speech. Rewards and refreshes cannot reopen a collapsed panel. |
| Expanded | Explicit expansion or a chosen desktop floating position with free space | Target 320 pixels wide and about 144 high: character, lesson, one sentence, one main action and three icons for speech, more and collapse. |
| Quiet | Formal exam attempt | Hide embedded and floating versions and stop speech. Do not replay old messages on exit. |

Default to automatic docking for new users. Preserve chosen positions, character, rate and collapse state. After dragging, resizing, keyboard appearance or content growth, keep clear of the composer, send, source audio, record and submit controls. Fall back to a workbench entry when no space remains. Explicit expansion in narrow windows uses layout space. Escape and outside clicks dismiss menus. Mount one companion at a time.

Use an unframed bust with readable eyes and mouth movements. Keep all four characters and the 3D to 2D fallback. Tapping the compact avatar only expands it. More contains portrait choices, adventure theme following, placement, 3D or illustrated style, speed and auto-read. Do not loop celebration at idle. Stay quiet during recording and celebrate briefly after an actual claim. Use static poses and labels for reduced motion.

### P0: Read what is shown

Manual playback reads the complete short prompt. Listen to tutor reply is a separate, clearly sourced action. Auto-read stays off by default and, if enabled, reads only newly settled replies in the current session once. Allow cancellation during synthesis. Yield audio before recording, source playback or dictation starts. Cancel synthesis and playback on collapse, session change or exam entry. Discard late responses without cancelling speech owned by other players. If speech fails, retain the text and primary action. Never silently switch to an external service.

### P1: Resume the right activity

During an active exercise or question, respond only to its state. Otherwise keep the [continuity order](../../../../plugins/dsh-study/docs/learning-continuity-spec.md): onboarding, unfinished test, listening or recitation, targeted practice, ready classroom, unclaimed marks. Compare the two resume positions by current session first, then recency. Only resume across sessions in the same workspace. With no valid task, stay quiet and offer material selection on expansion. Correct the earlier rewards-first wording in the companion specification at implementation.

| Context | Example prompt | Action and limit |
| --- | --- | --- |
| First visit | Pick a textbook with a parent | Import a textbook; direct questions remain available. |
| English listening | Let's listen from sentence 4 | Resume the original audio and segment. Position 4 does not mean four completed sentences. |
| Chinese recitation | Let's continue Spring Dawn at line 3 | Restore the previous mask without displaying or speaking hidden text. |
| Math practice | Try a new subtraction problem with regrouping? | Start practice only from a profile recommendation with valid materials. |
| Recording or submitted | I'm listening / Answer received | No second submit button. Preserve drafts on failure. Do not call an unassessed answer correct. |
| Unfinished test | Your last test is unfinished | Continue the original attempt. Enter quiet mode immediately for a formal exam. |

### P2: One hint on request

In ordinary practice, show the first hint bound to the question only when requested. For `32 - 8`, ask “How much can you subtract from 32 to reach 30 first?” If no hint exists, prefill the [original tutoring conversation](../../implemented/feature/2026-12-09-student-openmaic-conversation.md) for the learner to send. Tests use only their own hint rules and records. Characters may vary tone and gestures but never answers, permissions or learning evidence. No second chat, daily assignments, background model calls or independent grading.

## Implementation order

1. Separate prompt and reply speech in `companion-guide.ts`. Test the quiet rules shared by `CompanionStage`, listening, recitation and dictation players. Then adjust `CompanionOverlay`, workbench and styles, retaining renderer contracts and preferences.
2. Have `workbench.tsx` derive a single target with source, revision, title and position from existing resume data. Display and activate the same target. Revalidate on activation. If stale, report the change and offer reselection rather than opening another lesson. Do not add a full profile subscription when the sidebar is hidden.
3. Cover resume, recording, submission and return in listening first, then recitation and math hints. Trigger feedback only on an actual submission or claim receipt. Keep parent verification in the parent overview.

## Alternatives considered

**Only enlarge characters or add skins.** More prominence costs exercise space and fixes neither mismatched speech nor recording interference. Prioritize framing, states and docking.

**Generate a recommendation with a model every turn.** Flexible phrasing adds latency and text transfers while still requiring deterministic position, question and exam data. Reuse the original conversation only for explicit follow-ups.

## Acceptance criteria

- In an isolated DSH profile, use `ego-browser` at widths of 320, 390, 1366 and 1908 pixels. Cover light and dark themes, long titles, keyboard, zoom, drag and reduced motion. The expanded view offers at most four actions with accessible icon names and tooltips. The companion never intercepts key controls.
- Combine a previous reply, both resume positions and rewards. One primary action opens the correct content. Test workspace changes, stale sources, double clicks and failed submissions without mixing questions, duplicate submissions or lost drafts.
- Start recording, source audio, dictation or an exam during synthesis and during playback. Speech stops immediately and late responses cannot restart it. Test both mounts, session and character changes, and WebGL failure without duplicate instances or audio.
- Viewing, collapsing, listening and switching personas create no evidence or teaching model calls. At implementation run Study typecheck, build, tests and documentation checks, and have a product or design reviewer check the real client.

## Risks

Compact suggestions are less visible, so retain the same recognizable entry in the workbench. Old preferences cannot distinguish deliberate placement from a saved default. Keep existing positions and offer opt-in automatic docking. Resume data may omit the title or sentence count. Show only known facts and never draw a completion bar from a position alone.
