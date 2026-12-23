---
name: textbook-pipeline-formal-verify
description: Formally verify the dsh-study textbook page parsing, concurrency cap, human-edit protection, CAS optimistic locking, and whole-book review/publish pipeline (`TextbookStore`, `processTextbook`, and `StudentTextbooks`) using TLA+/TLC exhaustive model checking plus a real-code verifier. Use whenever changing `plugins/dsh-study/src/student/textbooks/store.ts`, `processing.ts`, or `service.ts`, or reviewing textbook concurrency, manual-draft protection, or stale-publish prevention.
---

# Formal verification: Study textbook parsing & whole-book review pipeline

This skill guards the concurrency, manual-edit protection, CAS revision, and source-bound publication promises of `dsh-study`'s textbook ingestion and review pipeline.

## Covered code & sync baseline

A change touches verified code if it edits any of the following files or functions:

| File | Covered functions | Synced SHA-256 |
|---|---|---|
| `plugins/dsh-study/src/student/textbooks/store.ts` | `TextbookStore.{upload, parsed, command, savePage, updateBook}` | `c9952777e33957c37415347f3b6225c689e641566ca62129830319461b8a690a` |
| `plugins/dsh-study/src/student/textbooks/processing.ts` | `processTextbook`, `textbookSnapshot` | `1c361862a7c0d7838dbc3f599bc6c20edddd95ca2f614a5c87fef9efe9162d73` |
| `plugins/dsh-study/src/student/textbooks/service.ts` | `StudentTextbooks.{drain, processBooks, wake, wakeBooks}` | `de5c1c08e13dcb2f422d6a112b7a5a21ad9810c83835d1fd4952b1fc5533594e` |

- **Last confirmed baseline:** `dsh-study` `main` (verified against the SHA-256 fingerprints above; `run-formal-verify.mjs` prints current SHA-256 values on every run so drift is immediately visible).
- Advance the baseline and SHA-256 fingerprints in this table **only after** confirming both `spec/TextbookPipelineProtocol.tla` and `scripts/check-real-code.ts` still accurately describe the modified code and pass cleanly.

## Verified properties (plain language)

Each invariant protects a concrete user promise:

- **I1 (`InvManualEditNeverOverwritten`):** Automatic page parsing and automatic review corrections never overwrite human-proofread text (`content.source === 'manual'`); re-parses are quarantined into `candidate`, and automatic review stops with `needs-correction` instead of auto-repairing a manual page. *Harm prevented:* silent loss of parent proofreading work.
- **I2 (`InvConcurrencyBounded`):** At most 3 page-parsing workers run concurrently per workspace (never two workers on the same page), and whole-book processing runs strictly serially (`<= 1`). *Harm prevented:* unbounded parallel vision calls or concurrent whole-book jobs exhausting the shared review budget.
- **I3 (`InvPublishMatchesCurrentSource`):** Whole-book processing never publishes `knowledge.json` or marks a job `ready` if any page upload, exclusion, or edit changed `textbookSnapshot.sourceKey` mid-flight. *Harm prevented:* publishing a stale knowledge catalog out of sync with the textbook pages.
- **I4 (`InvCompleteRequiresConfirmedCleanPages`):** A confirmed textbook (`confirmedAt !== undefined`) always has all expected active pages present, ordered, confirmed, and free of unresolved `candidate` drafts; any subsequent page upload, edit, or exclusion clears `confirmedAt`. *Harm prevented:* downstream study lessons citing incomplete or unreviewed pages.
- **I5 (`InvExcludedNeverQueuedOrParsing`):** Excluding a page resets `queued`/`parsing` back to `received`, and delayed `parsed()` commits from excluded pages or superseded `job.id` workers are rejected with conflict. *Harm prevented:* discarded photos or stale OCR workers corrupting active pages.
- **I6 (`InvBoundedRetriesAndRevisions`):** Automatic parse attempts stay `<= 3`, automatic page corrections stay `<= 2`, and CAS `savePage` / `updateBook` rejects stale revisions. *Harm prevented:* infinite paid retry loops and lost updates.

## Run the check

Prerequisites: Java 21+ (`java` on `PATH`), Node 24+ with `pnpm`, and pinned `tla2tools.jar v1.8.0` (SHA-256 `b6cd3c359d6b9f5ee8af6699fb8e0e87606cbbff644954fbe79fd8f4b68da6f7`) at `~/.cache/pstack-tla/tla2tools.jar` (or set `TLA2TOOLS_JAR`).

Run all three layers (full-pipeline TLC model + 4-page concurrency-cap TLC model + real-code `TextbookStore`/`processTextbook` verifier) with one command from the repository root:

```sh
.claude/skills/textbook-pipeline-formal-verify/scripts/run-formal-verify.mjs
```

Useful flags:

- `--download` fetches pinned `tla2tools.jar v1.8.0` into `~/.cache/pstack-tla/tla2tools.jar` and verifies its SHA-256 before running.
- `--tlc-only` runs both TLC configurations (~1–2s).
- `--code-only` runs only the real-code verifier (~1.5s).

### Reading TLA+ / TLC results

Read every TLC result with the pstack `/statechart` skill:

- When TLC reports an invariant violation, run `/statechart` to show the shortest counterexample path in plain words before proposing a fix.
- When TLC passes, `/statechart` draws a state transition diagram of the textbook pipeline so reviewers can inspect it without reading TLA+.

## Scope, bounds, and assumptions

What is verified:

- **TLA+ full pipeline model (`spec/TextbookPipelineProtocol.cfg`):** Exhaustive BFS over 2 pages, `MaxParseWorkers = 3`, `MaxParseAttempts = 3`, `MaxCorrectionAttempts = 2`, `MaxPageRev = 7`, `MaxSnap = 8` (72,088 generated states, 34,902 distinct states, depth 20, all 12 actions exercised).
- **TLA+ concurrency cap model (`spec/TextbookPipelineConcurrency.cfg`):** Exhaustive BFS over 4 pages contending for `MaxParseWorkers = 3` (`MaxPageRev = 4`, `MaxSnap = 6`, 65,625 generated states, 20,316 distinct states, depth 17).
- **Real-code verifier (`scripts/check-real-code.ts`):** Executes real `TextbookStore` (over local filesystem with CAS `createIfAbsent` / `replaceIfVersion` version checks) and real `processTextbook` against I1, I3, I4, I5, and I6.

Assumptions and exclusions (not covered by a pass):

- `StudentTextbooks.serialize(owner.workspace, ...)` serializes metadata commits per workspace while model/vision calls execute outside the lock.
- Not covered: Jev HTTP proxy / network 451 errors, external vision OCR accuracy (`parser.ts`), textbook page reorganization (`organize()`), Phone LAN TLS transport, and multi-process writes to the same workspace directory.

## Real bug vs. modeling drift

1. **Real-code verifier fails (`[REAL-CODE VERIFICATION FAILED]`):** The failure ran directly against `TextbookStore` or `processTextbook`. Inspect the cited invariant and line numbers; unless an intentional product rule changed, this is a **real bug**.
2. **TLC fails, real-code passes:** Read the counterexample trace with `/statechart` and compare each transition line-by-line against `store.ts`, `processing.ts`, and `service.ts`:
   - If the real code allows every step in the trace, it is a **real bug** in product code.
   - If the real code blocks a step with a guard omitted from TLA+, it is **modeling drift** — tighten the TLA+ guard and cite the source line.
3. **Never weaken an invariant to make a check pass.**

## Updating the verification for intended changes

1. Update `spec/TextbookPipelineProtocol.tla` and `scripts/check-real-code.ts` to match the intended behavior.
2. Prove the check can still fail by temporarily removing or weakening the guarded check in a scratch edit, observing the failure, and reverting the scratch edit.
3. Re-run `run-formal-verify.mjs` until all three stages pass, then update the SHA-256 fingerprints in the table above (or invoke `/maintain-formal-verification-skill`).
