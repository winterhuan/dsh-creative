---
name: mistake-sync-formal-verify
description: Formally verify the dsh-study paper mistake synchronization and whole-paper recognition protocol (`MistakeStore` and `StudentMistakes`) using TLA+/TLC exhaustive model checking plus a real-code SQLite state-space explorer. Use whenever changing `plugins/dsh-study/src/student/mistakes/store.ts`, `service.ts`, or `schema.ts`, or reviewing concurrency, optimistic locking, idempotent retries, crash recovery, or human-edit protection in Study mistakes.
---

# Formal verification: Study mistake sync & recognition protocol

This skill guards the concurrency, persistence, and synchronization promises of `dsh-study`'s paper mistake intake and whole-paper OCR recognition flow across Desktop, Phone, background recognition jobs, and Host restarts.

## Covered code & sync baseline

A change touches verified code if it edits any of the following files or functions:

| File | Covered functions | Synced SHA-256 |
|---|---|---|
| `plugins/dsh-study/src/student/mistakes/store.ts` | `MistakeStore.{write, recognitionCandidates, endIntake, completeRecognition, upload, cleanup, recover}` | `f29f861ba49463c6764e94d7ee2f4409c879517334bfb4914b40f230a2d23ee0` |
| `plugins/dsh-study/src/student/mistakes/service.ts` | `StudentMistakes.{command, parse, upload}` | `a59388bae0e7e8fb7aeff1bd5e1fc7a20be8a7b27ba3b3a9daca6d3309a615f7` |

- **Last confirmed baseline:** `dsh-study` `v0.5.91`, after relational v6 migration and record-store initialization changes (verified against the SHA-256 fingerprints above; TLA+/TLC and the real-code SQLite explorer both pass, and `run-formal-verify.mjs` prints current SHA-256 values on every run so drift is immediately visible).
- Advance the baseline release tag and SHA-256 fingerprints in this table **only after** you confirm both `spec/MistakeSyncProtocol.tla` and `scripts/check-real-code.ts` still accurately describe the modified code and pass cleanly.

## Verified properties (plain language)

Each invariant protects a concrete user promise:

- **I1 (`InvNoHumanWorkOverwritten`):** Background paper recognition never deletes or overwrites a mistake that a parent or student already edited or confirmed. *Harm prevented:* silent loss of manual proofreading when a delayed OCR job finishes.
- **I2 (`InvConfirmedMonotonic`):** Once a mistake is confirmed, it can never silently regress back to an unconfirmed candidate. *Harm prevented:* confirmed mistakes disappearing from the mistake notebook or re-entering draft cleanup.
- **I3 (`InvClosedBatchConsistent`):** A closed intake never retains running recognition pages or unconfirmed candidates, and `finish` / `clean-empty` refuse premature closure or non-empty deletion. *Harm prevented:* losing unreviewed candidates or stranding active OCR jobs on closed intakes.
- **I4 (`InvIdempotencyIntact`):** Retrying the same `operationId` with the same payload is a strict no-op that does not advance `mistake_clock`, while reusing an `operationId` with a different payload is rejected. *Harm prevented:* duplicate writes or silent payload tampering during offline Phone retries.
- **I5 (`InvTombstonesFinalAndClockBounded`):** `mistake_clock` never moves backward, every row's `revision` stays within the clock, and deleted tombstones (`body = null`) never resurrect. *Harm prevented:* incremental sync (`changes(after)`) missing edits or deleted items reappearing on Phone/Desktop.
- **I6 (`InvRunningPagesHaveRequestId`):** Every `running` page carries a concrete `requestId`, new uploads are blocked while recognition is running, and Host restart recovery transitions orphaned `running` pages to `failed`. *Harm prevented:* half-paper uploads corrupting OCR or stuck `running` batches blocking `finish` forever.

## Run the check

Prerequisites: Java 21+ (`java` on `PATH`), Node 24+ with `pnpm`, and pinned `tla2tools.jar` `v1.8.0` (SHA-256 `b6cd3c359d6b9f5ee8af6699fb8e0e87606cbbff644954fbe79fd8f4b68da6f7`) at `~/.cache/pstack-tla/tla2tools.jar` (or set `TLA2TOOLS_JAR`).

Run both layers (TLA+/TLC exhaustive model check + real `MistakeStore` SQLite state-space explorer) with one command from the repository root:

```sh
.claude/skills/mistake-sync-formal-verify/scripts/run-formal-verify.mjs
```

Useful flags:

- `--download` fetches pinned `tla2tools.jar v1.8.0` into `~/.cache/pstack-tla/tla2tools.jar` and verifies its SHA-256 before running.
- `--tlc-only` runs only the TLA+/TLC model checker (`spec/MistakeSyncProtocol.tla`, ~1–2s).
- `--code-only` runs only the real-code SQLite state-space explorer (`scripts/check-real-code.ts`, ~20s).

### Reading TLA+ / TLC results

Read every TLC result with the pstack `/statechart` skill:

- When TLC reports an invariant violation, run `/statechart` to render the shortest counterexample path in plain words before proposing a fix.
- When TLC passes, `/statechart` draws a diagram of how the protocol moves between states so reviewers can inspect the state graph without reading TLA+.

## Scope, bounds, and assumptions

What is verified:

- **TLA+ model (`spec/MistakeSyncProtocol.tla` + `.cfg`):** Exhaustive BFS over every interleaving of 1 batch, `Pages = {"p1", "p2"}`, `Questions = {"q1", "q2"}`, `Ops = {"op1", "op2"}`, and `MaxClock = 7` (40,969 generated states, 17,285 distinct states, depth 8).
- **Real-code explorer (`scripts/check-real-code.ts`):** Executes the real `MistakeStore` against in-memory `node:sqlite` and real `sharp` PNG persistence up to BFS depth 6 (173 distinct states, 427 valid transitions) plus negative boundary probes at every reached state.

Key assumptions and exclusions (not covered by a pass):

- **Workspace serialization & concurrent upload hardening:** `StudentMistakes` serializes mutating commands through `StudentRecords.run(workspace, ...)`, and `MistakeStore.upload()` now re-reads the latest `batch` inside its post-`storePhoto` write transaction so even unserialized concurrent `upload()` calls cannot drop pages, clear `running` state, or reopen a closed batch (verified by `verifyConcurrentUploadInvariants()` in `scripts/check-real-code.ts`).
- **Not covered:** Phone Android offline queue persistence (`phone/`), OCR model extraction accuracy (`parser.ts`), multi-batch cross-entity queries, filesystem symlink races outside `MistakeStore`, and multi-process access to the same SQLite file.

## Real bug vs. modeling drift

When a check fails, classify it before editing anything:

1. **Real-code explorer fails (`[REAL-CODE VERIFICATION FAILED]`):** The failure executed directly against `MistakeStore` and SQLite. Replay the printed shortest trace against the code lines named in the invariant. Unless a schema or intentional product rule changed (so the explorer's action generator now sends an invalid command), this is a **real bug in product code**.
2. **TLC fails, real-code passes:** Use `/statechart` to read the counterexample trace and compare each step line-by-line against `store.ts` and `service.ts`:
   - If the real code actually allows every step in the counterexample, you found a **real bug** (often deeper than depth 6 or involving a crash/interleaving the code explorer did not reach).
   - If the real code has a guard that the TLA+ action omitted, it is **modeling drift** — tighten the TLA+ guard and cite the exact source line.
3. **Never weaken an invariant to make a failing check pass.** If product requirements genuinely changed a promise, update the invariant only with explicit review and record why.

## Updating the verification for intended changes

When an intentional change modifies `MistakeStore` or `StudentMistakes` behavior:

1. Update `spec/MistakeSyncProtocol.tla` so every action and guard stays 1:1 with the code, keeping indivisible SQLite transactions indivisible in the model.
2. Update `scripts/check-real-code.ts` to exercise any new action or guard and keep negative boundary probes aligned.
3. Prove the updated check can still fail by temporarily removing or weakening the guarded check in a scratch edit, observing the check fail, and reverting the scratch edit.
4. Re-run `run-formal-verify.mjs` until both layers pass, then update the sync release tag and SHA-256 fingerprints in the table above (or invoke `/maintain-formal-verification-skill`).
