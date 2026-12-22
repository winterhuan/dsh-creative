------------------------ MODULE TextbookPipelineProtocol ------------------------
(*
 * Formal model of the dsh-study textbook page parsing & whole-book review/publish
 * pipeline.
 *
 * Covered source files (plugins/dsh-study/src/student/textbooks/):
 *   - store.ts      : TextbookStore.{upload, parsed, command, savePage, updateBook}
 *   - processing.ts : processTextbook, textbookSnapshot
 *   - service.ts    : StudentTextbooks.{drain, processBooks, wake, wakeBooks}
 *
 * Concurrency bounds modeled faithfully from source:
 *   - At most MaxParseWorkers (= 3) concurrent page-parsing workers per workspace (service.ts:420)
 *   - At most 1 whole-book processing job active per workspace (service.ts:374)
 *   - At most MaxParseAttempts (= 3) automatic parse attempts per job (service.ts:400, 410)
 *   - At most MaxCorrectionAttempts (= 2) automatic page corrections (processing.ts:117)
 *)
EXTENDS Naturals, FiniteSets

CONSTANTS
  Pages,                \* e.g. {"p1", "p2", "p3", "p4"}
  MaxParseWorkers,      \* 3 (service.ts:420)
  MaxParseAttempts,     \* 3 (service.ts:400, 410)
  MaxCorrectionAttempts,\* 2 (processing.ts:117)
  MaxPageRev,           \* Upper bound on per-page CAS revision
  MaxSnap               \* Upper bound on abstract textbookSnapshot version

VARIABLES
  bookRev,              \* book.revision (CAS)
  bookConfirmed,        \* book.confirmedAt # undefined
  pages,                \* [p \in Pages |-> record of page state]
  parseWorkers,         \* Active in-flight page parse workers: set of [page, jobId, correction]
  bookJob,              \* Active or terminal whole-book processing state
  publishedSnap,        \* Snapshot version of published knowledge.json (0 = none)
  snapVersion,          \* Monotonic abstract digest of textbookSnapshot.sourceKey
  manualLost,           \* Ghost: TRUE if automatic parse/correction overwrites manual content
  stalePublished        \* Ghost: TRUE if knowledge.json published for a stale sourceKey

vars == <<bookRev, bookConfirmed, pages, parseWorkers, bookJob, publishedSnap, snapVersion, manualLost, stalePublished>>

PageStatuses == {"absent", "received", "queued", "parsing", "review", "confirmed", "failed"}
ContentSources == {"none", "agent", "manual"}
JobStates == {"none", "queued", "reviewing", "generating", "checking", "ready", "stale", "needs-correction"}

ActivePages == {p \in Pages : pages[p].status # "absent" /\ ~pages[p].excluded}
AllPagesUploaded == \A p \in Pages : pages[p].status # "absent"

Init ==
  /\ bookRev = 1
  /\ bookConfirmed = FALSE
  /\ pages = [p \in Pages |-> [
       status     |-> "absent",
       excluded   |-> FALSE,
       rev        |-> 0,
       source     |-> "none",
       hasCand    |-> FALSE,
       jobId      |-> 0,
       attempts   |-> 0,
       corrCount  |-> 0,
       correction |-> FALSE
     ]]
  /\ parseWorkers = {}
  /\ bookJob = [state |-> "none", id |-> 0, snap |-> 0, automatic |-> TRUE]
  /\ publishedSnap = 0
  /\ snapVersion = 1
  /\ manualLost = FALSE
  /\ stalePublished = FALSE

-----------------------------------------------------------------------------
(* 1. Upload page photo with optional immediate queue intent: store.ts:210-230 *)
UploadPage(p, queueNow) ==
  /\ pages[p].status = "absent"
  /\ snapVersion < MaxSnap
  /\ pages' = [pages EXCEPT ![p] = [
       status     |-> IF queueNow THEN "queued" ELSE "received",
       excluded   |-> FALSE,
       rev        |-> 1,
       source     |-> "none",
       hasCand    |-> FALSE,
       jobId      |-> IF queueNow THEN 1 ELSE 0,
       attempts   |-> 0,
       corrCount  |-> 0,
       correction |-> FALSE
     ]]
  /\ bookRev' = IF bookConfirmed THEN bookRev + 1 ELSE bookRev
  /\ bookConfirmed' = FALSE
  /\ snapVersion' = snapVersion + 1
  /\ UNCHANGED <<parseWorkers, bookJob, publishedSnap, manualLost, stalePublished>>

(* 2. Queue page for parsing: store.ts:319-323 *)
QueuePage(p) ==
  /\ pages[p].status \in {"received", "failed", "review", "confirmed"}
  /\ ~pages[p].excluded
  /\ pages[p].rev < MaxPageRev
  /\ snapVersion < MaxSnap
  /\ pages' = [pages EXCEPT ![p] = [@ EXCEPT
       !.status = "queued",
       !.rev = @ + 1,
       !.jobId = pages[p].jobId + 1,
       !.attempts = 0,
       !.correction = FALSE]]
  /\ bookRev' = IF bookConfirmed THEN bookRev + 1 ELSE bookRev
  /\ bookConfirmed' = FALSE
  /\ snapVersion' = snapVersion + 1
  /\ UNCHANGED <<parseWorkers, bookJob, publishedSnap, manualLost, stalePublished>>

(* 3. Drain starts a page parse worker (strictly <= MaxParseWorkers=3): service.ts:393-425 *)
StartParseWorker(p) ==
  /\ Cardinality(parseWorkers) < MaxParseWorkers
  /\ ~\E w \in parseWorkers : w.page = p
  /\ pages[p].status = "queued"
  /\ ~pages[p].excluded
  /\ pages[p].jobId > 0
  /\ pages[p].attempts < MaxParseAttempts
  /\ pages[p].rev < MaxPageRev
  /\ pages' = [pages EXCEPT ![p] = [@ EXCEPT
       !.status = "parsing",
       !.rev = @ + 1,
       !.attempts = @ + 1]]
  /\ parseWorkers' = parseWorkers \cup {[page |-> p, jobId |-> pages[p].jobId, correction |-> pages[p].correction]}
  /\ UNCHANGED <<bookRev, bookConfirmed, bookJob, publishedSnap, snapVersion, manualLost, stalePublished>>

(* 4. Parse worker commits result via store.parsed(): store.ts:233-259 *)
CompleteParseWorker(w) ==
  /\ w \in parseWorkers
  /\ LET p == w.page
         cur == pages[p]
         canCommit == (cur.jobId = w.jobId /\ cur.status = "parsing" /\ ~cur.excluded)
         isAutoCorrection == (w.correction /\ cur.source = "agent" /\ ~cur.hasCand)
     IN
       IF ~canCommit THEN
         \* Stale job or excluded page rejected with TextbookError('conflict')
         /\ parseWorkers' = parseWorkers \ {w}
         /\ UNCHANGED <<bookRev, bookConfirmed, pages, bookJob, publishedSnap, snapVersion, manualLost, stalePublished>>
       ELSE
         /\ cur.rev < MaxPageRev
         /\ snapVersion < MaxSnap
         /\ LET nextSource == IF cur.source = "none" \/ isAutoCorrection THEN "agent" ELSE cur.source
                nextHasCand == IF cur.source # "none" /\ ~isAutoCorrection THEN TRUE ELSE cur.hasCand
                overwroteManual == (cur.source = "manual" /\ nextSource # "manual")
            IN
              /\ pages' = [pages EXCEPT ![p] = [@ EXCEPT
                   !.status = "review",
                   !.rev = @ + 1,
                   !.source = nextSource,
                   !.hasCand = nextHasCand,
                   !.correction = FALSE]]
              /\ parseWorkers' = parseWorkers \ {w}
              /\ snapVersion' = snapVersion + 1
              /\ manualLost' = (manualLost \/ overwroteManual)
              /\ UNCHANGED <<bookRev, bookConfirmed, bookJob, publishedSnap, stalePublished>>

(* 5. Parse worker fails: retry if attempts < MaxParseAttempts else failed: service.ts:405-413 *)
FailParseWorker(w) ==
  /\ w \in parseWorkers
  /\ LET p == w.page
         cur == pages[p]
         stillOwns == (cur.jobId = w.jobId /\ cur.status = "parsing")
     IN
       IF ~stillOwns THEN
         /\ parseWorkers' = parseWorkers \ {w}
         /\ UNCHANGED <<bookRev, bookConfirmed, pages, bookJob, publishedSnap, snapVersion, manualLost, stalePublished>>
       ELSE
         /\ cur.rev < MaxPageRev
         /\ LET retry == (cur.attempts < MaxParseAttempts)
            IN
              /\ pages' = [pages EXCEPT ![p] = [@ EXCEPT
                   !.status = IF retry THEN "queued" ELSE "failed",
                   !.rev = @ + 1]]
              /\ parseWorkers' = parseWorkers \ {w}
              /\ UNCHANGED <<bookRev, bookConfirmed, bookJob, publishedSnap, snapVersion, manualLost, stalePublished>>

(* 6. Human edits or confirms a page: store.ts:324-330 *)
HumanEditPage(p, confirmFlag) ==
  /\ pages[p].status \in {"review", "confirmed"}
  /\ pages[p].source # "none"
  /\ ~pages[p].excluded
  /\ pages[p].rev < MaxPageRev
  /\ snapVersion < MaxSnap
  /\ pages' = [pages EXCEPT ![p] = [@ EXCEPT
       !.source = "manual",
       !.hasCand = FALSE,
       !.status = IF confirmFlag THEN "confirmed" ELSE "review",
       !.rev = @ + 1,
       !.correction = FALSE]]
  /\ bookRev' = IF bookConfirmed THEN bookRev + 1 ELSE bookRev
  /\ bookConfirmed' = FALSE
  /\ snapVersion' = snapVersion + 1
  /\ UNCHANGED <<parseWorkers, bookJob, publishedSnap, manualLost, stalePublished>>

(* 7. Exclude or restore a page: store.ts:311 *)
ToggleExcludePage(p) ==
  /\ pages[p].status # "absent"
  /\ pages[p].rev < MaxPageRev
  /\ snapVersion < MaxSnap
  /\ LET nextExcl == ~pages[p].excluded
         nextStatus == IF pages[p].status \in {"queued", "parsing"} THEN "received" ELSE pages[p].status
     IN
       /\ pages' = [pages EXCEPT ![p] = [@ EXCEPT
            !.excluded = nextExcl,
            !.status = nextStatus,
            !.rev = @ + 1]]
       /\ bookRev' = IF bookConfirmed THEN bookRev + 1 ELSE bookRev
       /\ bookConfirmed' = FALSE
       /\ snapVersion' = snapVersion + 1
       /\ UNCHANGED <<parseWorkers, bookJob, publishedSnap, manualLost, stalePublished>>

(* 8. Complete book confirmation: store.ts:299-305 *)
CompleteBook ==
  /\ ~bookConfirmed
  /\ ActivePages = Pages
  /\ \A p \in Pages : pages[p].status = "confirmed" /\ ~pages[p].hasCand
  /\ bookConfirmed' = TRUE
  /\ bookRev' = bookRev + 1
  /\ UNCHANGED <<pages, parseWorkers, bookJob, publishedSnap, snapVersion, manualLost, stalePublished>>

(* 9. Start whole-book review (strictly serial: at most 1 active job): service.ts:374 + processing.ts:50-56 *)
StartBookReview ==
  /\ bookJob.state \in {"none", "ready", "stale", "needs-correction"}
  /\ bookJob.id < 2
  /\ ActivePages = Pages
  /\ \A p \in Pages : pages[p].source # "none" /\ ~pages[p].hasCand /\ pages[p].status \in {"review", "confirmed"}
  /\ bookJob' = [state |-> "reviewing", id |-> bookJob.id + 1, snap |-> snapVersion, automatic |-> TRUE]
  /\ UNCHANGED <<bookRev, bookConfirmed, pages, parseWorkers, publishedSnap, snapVersion, manualLost, stalePublished>>

(* 10. Automatic review rejects an agent-only review page and schedules bounded repair: processing.ts:115-122 *)
ReviewTriggerRepair(p) ==
  /\ bookJob.state = "reviewing"
  /\ bookJob.snap = snapVersion
  /\ bookJob.automatic
  /\ pages[p].source = "agent"
  /\ pages[p].status = "review"
  /\ ~pages[p].excluded
  /\ ~pages[p].hasCand
  /\ pages[p].corrCount < MaxCorrectionAttempts
  /\ pages[p].rev < MaxPageRev
  /\ snapVersion < MaxSnap
  /\ pages' = [pages EXCEPT ![p] = [@ EXCEPT
       !.status = "queued",
       !.rev = @ + 1,
       !.jobId = pages[p].jobId + 1,
       !.attempts = 0,
       !.corrCount = @ + 1,
       !.correction = TRUE]]
  /\ bookJob' = [bookJob EXCEPT !.state = "queued", !.snap = 0]
  /\ snapVersion' = snapVersion + 1
  /\ UNCHANGED <<bookRev, bookConfirmed, parseWorkers, publishedSnap, manualLost, stalePublished>>

(* 11. Whole-book review detects stale sourceKey and aborts without publishing: processing.ts:46, 215 *)
BookReviewStale ==
  /\ bookJob.state \in {"reviewing", "generating", "checking"}
  /\ bookJob.snap # snapVersion
  /\ bookJob' = [bookJob EXCEPT !.state = "stale"]
  /\ UNCHANGED <<bookRev, bookConfirmed, pages, parseWorkers, publishedSnap, snapVersion, manualLost, stalePublished>>

(* 12. Whole-book review passes final current(true) check and publishes knowledge.json: processing.ts:199-211 *)
BookPublishReady ==
  /\ bookJob.state = "reviewing"
  /\ bookJob.snap = snapVersion
  /\ ActivePages = Pages
  /\ \A p \in Pages : pages[p].source # "none" /\ ~pages[p].hasCand /\ pages[p].status \in {"review", "confirmed"}
  /\ \A p \in Pages : pages[p].rev < MaxPageRev
  /\ LET stale == (bookJob.snap # snapVersion)
         nextPages == [p \in Pages |->
                         IF pages[p].status # "confirmed" THEN
                           [pages[p] EXCEPT !.status = "confirmed", !.rev = @ + 1]
                         ELSE pages[p]]
     IN
       /\ pages' = nextPages
       /\ bookConfirmed' = TRUE
       /\ bookRev' = IF bookConfirmed THEN bookRev ELSE bookRev + 1
       /\ bookJob' = [bookJob EXCEPT !.state = "ready", !.snap = snapVersion]
       /\ publishedSnap' = snapVersion
       /\ stalePublished' = (stalePublished \/ stale)
       /\ UNCHANGED <<parseWorkers, snapVersion, manualLost>>

Next ==
  \/ \E p \in Pages, q \in BOOLEAN : UploadPage(p, q)
  \/ \E p \in Pages : QueuePage(p)
  \/ \E p \in Pages : StartParseWorker(p)
  \/ \E w \in parseWorkers : CompleteParseWorker(w)
  \/ \E w \in parseWorkers : FailParseWorker(w)
  \/ \E p \in Pages, c \in BOOLEAN : HumanEditPage(p, c)
  \/ \E p \in Pages : ToggleExcludePage(p)
  \/ CompleteBook
  \/ StartBookReview
  \/ \E p \in Pages : ReviewTriggerRepair(p)
  \/ BookReviewStale
  \/ BookPublishReady

Spec == Init /\ [][Next]_vars

-----------------------------------------------------------------------------
(* Safety Invariants *)

(* I1: Automatic parsing or automatic correction never overwrites manual human edits. *)
InvManualEditNeverOverwritten == ~manualLost

(* I2: Concurrent page parse workers <= 3 and whole-book processing is strictly serial. *)
InvConcurrencyBounded ==
  /\ Cardinality(parseWorkers) <= MaxParseWorkers
  /\ \A w1, w2 \in parseWorkers : w1.page = w2.page => w1 = w2

(* I3: Knowledge publication never succeeds for a stale source snapshot. *)
InvPublishMatchesCurrentSource ==
  /\ ~stalePublished
  /\ (bookJob.state = "ready" => publishedSnap = bookJob.snap)

(* I4: A confirmed book always has all active pages confirmed with no pending candidate. *)
InvCompleteRequiresConfirmedCleanPages ==
  bookConfirmed =>
    (ActivePages = Pages /\ (\A p \in Pages : pages[p].status = "confirmed" /\ ~pages[p].hasCand))

(* I5: Excluded pages never stay queued or parsing. *)
InvExcludedNeverQueuedOrParsing ==
  \A p \in Pages : pages[p].excluded => pages[p].status \notin {"queued", "parsing"}

(* I6: Retries and automatic corrections stay strictly bounded. *)
InvBoundedRetriesAndRevisions ==
  /\ \A p \in Pages : pages[p].attempts <= MaxParseAttempts
  /\ \A p \in Pages : pages[p].corrCount <= MaxCorrectionAttempts
  /\ \A p \in Pages : pages[p].rev <= MaxPageRev
  /\ snapVersion <= MaxSnap

=============================================================================
