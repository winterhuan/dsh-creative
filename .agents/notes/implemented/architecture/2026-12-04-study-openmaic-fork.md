# Agent Note: Study owns its OpenMAIC integration

Status: implemented

English | [中文](2026-12-04-study-openmaic-fork.zh.md)

## Problem

Textbook attachments, saved generation jobs and classroom results require changes to the generation path. Replacing a dependency’s tool registration through a Proxy hides these changes, while embedding another client bundle creates a second release and loading boundary.

## Decision

Maintain `winterhuan/dsh-study` as a fork of `THU-MAIC/dsh-openmaic`, based on `09c1693cfe83224db89fdd4abd245ac9174d3a05`. Publish one root package, `@winterhuan/dsh-study`. Retain the upstream tool, renderer and skill sources; keep textbook and record modules under `src/student/`. The Agent registers generation directly and invokes the existing durable course service. One client combines the textbook UI and OpenMAIC cards.

Generation preserves the official requirement/options and classroom-link result, adding the selected course ID. Materials upload separately; cancellation retains accepted jobs. The study skill guides generation and retries. The teaching and display skills serve conversation tutoring and are not prerequisites for course generation.

Replace the old package layer without renaming the `student` preset, Host IDs, record paths, credential keys or course/job identities. The existing cutover marker prevents repeat cleanup. Do not install the old and new package layers together. The DSH reference remains read-only; a build-only generator patch supports root-package discovery and npm protocol types.

The [interactive-course workflow](2026-11-12-student-learning-flow-architecture.md) and [record-integrity rules](2026-12-02-student-record-integrity.md) retain their behavioral ownership. This decision replaces package composition only; it does not add review, grading, CLI or backup workflows.

## Alternatives considered

**Keep the official dependency and replace its registered tools.** This keeps an untouched dependency but makes the actual generation behavior depend on interception. Direct source ownership makes changes and upstream comparisons reviewable.

**Use the official plugin alone.** It supplies generation and teaching tools but does not own the existing textbook library, stable local course records and saved result reads. Those modules remain necessary for the selected workflow.

## Verification

The native first-turn snapshot retains the existing tools and prompt. Tests cover interrupted generation, original-job continuation after reopening the store, attachment failures, result identity and official feedback. Installed-profile checks cover package replacement, retained credential records and a single published client.

## Consequences

The fork owns compatibility fixes and upstream merges. OpenMAIC is no longer an independently updated dependency; updates must be reviewed and tested with textbook generation. The upstream MIT notice remains. Browser playback and hosted teaching still depend on OpenMAIC; this is not a fork of its hosted classroom service.
