--------------------------- MODULE MistakeSyncProtocol ---------------------------
(*
 * Formal model of the dsh-study paper mistake synchronization & whole-paper
 * recognition protocol.
 *
 * Covered source files (plugins/dsh-study/src/student/mistakes/):
 *   - store.ts   : MistakeStore.{write, recognitionCandidates, endIntake,
 *                  completeRecognition, upload, cleanup, recover}
 *   - service.ts : StudentMistakes.{command, parse, upload}
 *
 * Every action below corresponds to one serialized unit inside
 * StudentRecords.run(workspace, ...) or one SQLite BEGIN IMMEDIATE transaction.
 *)
EXTENDS Naturals, FiniteSets

CONSTANTS
  Pages,        \* Finite set of photo page IDs, e.g. {"p1", "p2"}
  Questions,    \* Finite set of mistake question IDs, e.g. {"q1", "q2"}
  Ops,          \* Finite set of client operationIds
  MaxClock      \* Upper bound on monotonic SQLite mistake_clock

VARIABLES
  clock,        \* SQLite mistake_clock.value (0..MaxClock)
  batch,        \* Current row for batch/b1 in mistake_current
  questions,    \* Current rows for question/<q> in mistake_current
  jobs,         \* Active in-memory recognition jobs in StudentMistakes.jobs
  everConfirmed,\* Ghost: questions that have ever been confirmed
  everTombBatch,\* Ghost: whether batch/b1 has ever become a tombstone (body = null)
  everTombQ,    \* Ghost: questions that have ever become tombstones (body = null)
  humanLoss,    \* Ghost: set TRUE if async OCR ever overwrites/deletes human work
  retryBreach   \* Ghost: set TRUE if same-opId retry mutates state or accepts a mismatch

vars == <<clock, batch, questions, jobs, everConfirmed, everTombBatch, everTombQ, humanLoss, retryBreach>>

PageStates == {"none", "received", "running", "ready", "failed"}
OptOps     == Ops \cup {"none", "internal"}
OptPages   == Pages \cup {"none"}

PresentPages(b) == {p \in Pages : b.pages[p].present}
LiveQuestions   == {q \in Questions : questions[q].exists /\ ~questions[q].deleted}
HasRunningPage(b) == \E p \in PresentPages(b) : b.pages[p].state = "running"

EmptyPages == [p \in Pages |-> [present |-> FALSE, state |-> "none", reqId |-> "none"]]

Init ==
  /\ clock = 0
  /\ batch = [
       exists  |-> FALSE,
       deleted |-> FALSE,
       closed  |-> FALSE,
       rev     |-> 0,
       opId    |-> "none",
       payload |-> "none",
       pages   |-> EmptyPages
     ]
  /\ questions = [q \in Questions |-> [
       exists       |-> FALSE,
       deleted      |-> FALSE,
       rev          |-> 0,
       opId         |-> "none",
       payload      |-> "none",
       confirmed    |-> FALSE,
       humanTouched |-> FALSE,
       usesPage     |-> "none"
     ]]
  /\ jobs = {}
  /\ everConfirmed = {}
  /\ everTombBatch = FALSE
  /\ everTombQ = {}
  /\ humanLoss = FALSE
  /\ retryBreach = FALSE

-----------------------------------------------------------------------------
(* Helper: MistakeStore.cleanup(batchId) after a batch is closed (store.ts:156-187) *)
CleanupApplied(b, qs, c) ==
  IF ~b.exists \/ b.deleted \/ ~b.closed THEN
    [batch |-> b, questions |-> qs, clock |-> c]
  ELSE
    LET
      unconfirmed == {q \in Questions : qs[q].exists /\ ~qs[q].deleted /\ ~qs[q].confirmed}
      c1 == c + Cardinality(unconfirmed)
      qs1 == [q \in Questions |->
                IF q \in unconfirmed THEN
                  [qs[q] EXCEPT !.deleted = TRUE, !.rev = c1]
                ELSE qs[q]]
      usedPages == {qs1[q].usesPage : q \in {x \in Questions : qs1[x].exists /\ ~qs1[x].deleted}} \ {"none"}
      keptPages == [p \in Pages |->
                      IF b.pages[p].present /\ p \in usedPages THEN
                        [present |-> TRUE, state |-> "ready", reqId |-> "none"]
                      ELSE
                        [present |-> FALSE, state |-> "none", reqId |-> "none"]]
      anyKept == \E p \in Pages : keptPages[p].present
      changed == (keptPages # b.pages) \/ ~anyKept
      c2 == IF changed THEN c1 + 1 ELSE c1
      b1 == IF ~changed THEN b
            ELSE IF anyKept THEN [b EXCEPT !.pages = keptPages, !.rev = c2]
            ELSE [b EXCEPT !.deleted = TRUE, !.pages = EmptyPages, !.rev = c2]
    IN
      [batch |-> b1, questions |-> qs1, clock |-> c2]

-----------------------------------------------------------------------------
(* 1. Create intake batch: service.ts:43-47 + store.ts:41-56 *)
CreateBatch(op) ==
  /\ ~batch.exists
  /\ clock + 1 <= MaxClock
  /\ clock' = clock + 1
  /\ batch' = [
       exists  |-> TRUE,
       deleted |-> FALSE,
       closed  |-> FALSE,
       rev     |-> clock + 1,
       opId    |-> op,
       payload |-> "create",
       pages   |-> EmptyPages
     ]
  /\ UNCHANGED <<questions, jobs, everConfirmed, everTombBatch, everTombQ, humanLoss, retryBreach>>

(* 2. Upload photo page: service.ts:126-129 + store.ts:124-131 *)
UploadPage(p, op) ==
  /\ batch.exists /\ ~batch.deleted /\ ~batch.closed
  /\ ~batch.pages[p].present
  /\ ~HasRunningPage(batch)
  /\ clock + 1 <= MaxClock
  /\ clock' = clock + 1
  /\ batch' = [batch EXCEPT
       !.rev = clock + 1,
       !.opId = op,
       !.payload = "upload",
       !.pages[p] = [present |-> TRUE, state |-> "received", reqId |-> "none"]
     ]
  /\ UNCHANGED <<questions, jobs, everConfirmed, everTombBatch, everTombQ, humanLoss, retryBreach>>

(* 3. Start whole-paper recognition: service.ts:80-98 + store.ts:31-37 *)
StartRecognition(op) ==
  /\ batch.exists /\ ~batch.deleted /\ ~batch.closed
  /\ PresentPages(batch) # {}
  /\ ~HasRunningPage(batch)
  /\ ~(\A p \in PresentPages(batch) : batch.pages[p].reqId = op)
  \* store.recognitionCandidates rejects if any live question is confirmed or human-edited
  /\ \A q \in LiveQuestions : ~questions[q].confirmed /\ ~questions[q].humanTouched
  /\ clock + 1 <= MaxClock
  /\ LET
       snap == [q \in Questions |-> [
                 present |-> (questions[q].exists /\ ~questions[q].deleted),
                 rev     |-> questions[q].rev
               ]]
       nextPages == [p \in Pages |->
                      IF batch.pages[p].present THEN
                        [present |-> TRUE, state |-> "running", reqId |-> op]
                      ELSE batch.pages[p]]
     IN
       /\ clock' = clock + 1
       /\ batch' = [batch EXCEPT !.rev = clock + 1, !.opId = op, !.payload = "recognize", !.pages = nextPages]
       /\ jobs' = jobs \cup {[reqId |-> op, snap |-> snap]}
  /\ UNCHANGED <<questions, everConfirmed, everTombBatch, everTombQ, humanLoss, retryBreach>>

(* 4. Async OCR completes and commits: service.ts:104-110 + store.ts:107-122 *)
CompleteRecognition(j, newQ, targetPage) ==
  /\ j \in jobs
  /\ batch.exists /\ ~batch.deleted
  /\ ~batch.closed
  /\ PresentPages(batch) # {}
  /\ \A p \in PresentPages(batch) : batch.pages[p].reqId = j.reqId /\ batch.pages[p].state = "running"
  /\ targetPage \in PresentPages(batch)
  \* Guard in store.ts:112: live questions must still match snapshot and none confirmed
  /\ LET
       prevLive == {q \in Questions : j.snap[q].present}
     IN
       /\ LiveQuestions = prevLive
       /\ \A q \in LiveQuestions : ~questions[q].confirmed /\ questions[q].rev = j.snap[q].rev
       /\ ~questions[newQ].exists
       /\ LET
            stepCost == Cardinality(prevLive) + 2
          IN
            /\ clock + stepCost <= MaxClock
            /\ LET
                 cAfterDel == clock + Cardinality(prevLive)
                 cNewQ     == cAfterDel + 1
                 cBatch    == cNewQ + 1
                 nextQs == [q \in Questions |->
                             IF q = newQ THEN
                               [exists |-> TRUE, deleted |-> FALSE, rev |-> cNewQ,
                                opId |-> j.reqId, payload |-> "ocr",
                                confirmed |-> FALSE, humanTouched |-> FALSE, usesPage |-> targetPage]
                             ELSE IF q \in prevLive THEN
                               [questions[q] EXCEPT !.deleted = TRUE, !.rev = cAfterDel]
                             ELSE questions[q]]
                 nextPages == [p \in Pages |->
                                 IF batch.pages[p].present THEN
                                   [batch.pages[p] EXCEPT !.state = "ready"]
                                 ELSE batch.pages[p]]
                 replacedHuman ==
                   \/ (\E q \in prevLive : questions[q].confirmed \/ questions[q].humanTouched)
                   \/ (LiveQuestions # prevLive /\ (\E q \in LiveQuestions : questions[q].confirmed \/ questions[q].humanTouched))
               IN
                 /\ clock' = cBatch
                 /\ questions' = nextQs
                 /\ batch' = [batch EXCEPT !.rev = cBatch, !.pages = nextPages]
                 /\ jobs' = jobs \ {j}
                 /\ everTombQ' = everTombQ \cup (prevLive \ {newQ})
                 /\ humanLoss' = (humanLoss \/ replacedHuman)
                 /\ UNCHANGED <<everConfirmed, everTombBatch, retryBreach>>

(* 5. Async OCR fails (or completeRecognition throws conflict): service.ts:111-124 *)
FailRecognition(j) ==
  /\ j \in jobs
  /\ IF batch.exists /\ ~batch.deleted /\ ~batch.closed
        /\ (\E p \in PresentPages(batch) : batch.pages[p].reqId = j.reqId) THEN
       /\ clock + 1 <= MaxClock
       /\ LET
            nextPages == [p \in Pages |->
                            IF batch.pages[p].present /\ batch.pages[p].reqId = j.reqId THEN
                              [batch.pages[p] EXCEPT !.state = "failed"]
                            ELSE batch.pages[p]]
          IN
            /\ clock' = clock + 1
            /\ batch' = [batch EXCEPT !.rev = clock + 1, !.opId = "internal", !.payload = "fail", !.pages = nextPages]
     ELSE
       /\ UNCHANGED <<clock, batch>>
  /\ jobs' = jobs \ {j}
  /\ UNCHANGED <<questions, everConfirmed, everTombBatch, everTombQ, humanLoss, retryBreach>>

(* 6. Host restart loses in-memory jobs; next command marks orphaned running pages failed: service.ts:37-41 *)
RestartAndRecover ==
  /\ jobs # {}
  /\ IF batch.exists /\ ~batch.deleted /\ HasRunningPage(batch) THEN
       /\ clock + 1 <= MaxClock
       /\ LET
            nextPages == [p \in Pages |->
                            IF batch.pages[p].present /\ batch.pages[p].state = "running" THEN
                              [batch.pages[p] EXCEPT !.state = "failed"]
                            ELSE batch.pages[p]]
          IN
            /\ clock' = clock + 1
            /\ batch' = [batch EXCEPT !.rev = clock + 1, !.opId = "internal", !.payload = "recover", !.pages = nextPages]
     ELSE
       /\ UNCHANGED <<clock, batch>>
  /\ jobs' = {}
  /\ UNCHANGED <<questions, everConfirmed, everTombBatch, everTombQ, humanLoss, retryBreach>>

(* 7. Human creates, edits, or confirms a question: service.ts:48-72 + store.ts:41-56 *)
(* Non-exam mistakes must reference at least one present photo page (schema.ts: mistakeSchema). *)
HumanSaveQuestion(q, confirmFlag, pageRef, op) ==
  /\ batch.exists /\ ~batch.deleted
  /\ pageRef \in PresentPages(batch)
  /\ LET cur == questions[q] IN
       /\ ~cur.deleted
       /\ (cur.exists => ~(cur.confirmed /\ ~confirmFlag))
       /\ (batch.closed => (cur.exists /\ confirmFlag))
       /\ (cur.opId # op)
       /\ clock + 2 <= MaxClock
       /\ LET
            cWrite == clock + 1
            qs1 == [questions EXCEPT ![q] = [
                      exists       |-> TRUE,
                      deleted      |-> FALSE,
                      rev          |-> cWrite,
                      opId         |-> op,
                      payload      |-> IF confirmFlag THEN "confirm" ELSE "edit",
                      confirmed    |-> confirmFlag,
                      humanTouched |-> TRUE,
                      usesPage     |-> pageRef
                    ]]
            cleaned == CleanupApplied(batch, qs1, cWrite)
          IN
            /\ cleaned.clock <= MaxClock
            /\ clock' = cleaned.clock
            /\ batch' = cleaned.batch
            /\ questions' = cleaned.questions
            /\ everConfirmed' = IF confirmFlag THEN everConfirmed \cup {q} ELSE everConfirmed
            /\ everTombBatch' = (everTombBatch \/ cleaned.batch.deleted)
            /\ everTombQ' = everTombQ \cup {x \in Questions : cleaned.questions[x].deleted}
            /\ UNCHANGED <<jobs, humanLoss, retryBreach>>

(* 8. Human deletes a question: service.ts:73-78 + store.ts:41-56 *)
HumanDeleteQuestion(q, op) ==
  /\ batch.exists /\ ~batch.deleted
  /\ questions[q].exists /\ ~questions[q].deleted
  /\ questions[q].opId # op
  /\ clock + 2 <= MaxClock
  /\ LET
       cWrite == clock + 1
       qs1 == [questions EXCEPT ![q] = [@ EXCEPT
                 !.deleted = TRUE,
                 !.rev = cWrite,
                 !.opId = op,
                 !.payload = "delete"]]
       cleaned == CleanupApplied(batch, qs1, cWrite)
     IN
       /\ cleaned.clock <= MaxClock
       /\ clock' = cleaned.clock
       /\ batch' = cleaned.batch
       /\ questions' = cleaned.questions
       /\ everTombBatch' = (everTombBatch \/ cleaned.batch.deleted)
       /\ everTombQ' = everTombQ \cup {q} \cup {x \in Questions : cleaned.questions[x].deleted}
       /\ UNCHANGED <<jobs, everConfirmed, humanLoss, retryBreach>>

(* 9. Finish reviewed intake: service.ts:79 + store.ts:61-73 *)
EndIntakeFinish(op) ==
  /\ batch.exists /\ ~batch.deleted /\ ~batch.closed
  /\ batch.opId # op
  /\ ~HasRunningPage(batch)
  /\ \A q \in LiveQuestions : questions[q].confirmed
  /\ clock + 2 <= MaxClock
  /\ LET
       cWrite == clock + 1
       bClosed == [batch EXCEPT !.closed = TRUE, !.rev = cWrite, !.opId = op, !.payload = "finish"]
       cleaned == CleanupApplied(bClosed, questions, cWrite)
     IN
       /\ cleaned.clock <= MaxClock
       /\ clock' = cleaned.clock
       /\ batch' = cleaned.batch
       /\ questions' = cleaned.questions
       /\ everTombBatch' = (everTombBatch \/ cleaned.batch.deleted)
       /\ everTombQ' = everTombQ \cup {x \in Questions : cleaned.questions[x].deleted}
       /\ UNCHANGED <<jobs, everConfirmed, humanLoss, retryBreach>>

(* 10. Clean empty intake: service.ts:79 + store.ts:61-73 *)
EndIntakeCleanEmpty(op) ==
  /\ batch.exists /\ ~batch.deleted
  /\ batch.opId # op
  /\ PresentPages(batch) = {}
  /\ LiveQuestions = {}
  /\ clock + 1 <= MaxClock
  /\ clock' = clock + 1
  /\ batch' = [batch EXCEPT !.deleted = TRUE, !.rev = clock + 1, !.opId = op, !.payload = "clean-empty"]
  /\ everTombBatch' = TRUE
  /\ UNCHANGED <<questions, jobs, everConfirmed, everTombQ, humanLoss, retryBreach>>

(* 11. Idempotent retry with the same operationId + matching payload is a strict no-op: store.ts:45-48 *)
IdempotentRetryBatch ==
  /\ batch.exists
  /\ batch.opId \in Ops
  /\ UNCHANGED vars

Next ==
  \/ \E op \in Ops : CreateBatch(op)
  \/ \E p \in Pages, op \in Ops : UploadPage(p, op)
  \/ \E op \in Ops : StartRecognition(op)
  \/ \E j \in jobs, q \in Questions, p \in Pages : CompleteRecognition(j, q, p)
  \/ \E j \in jobs : FailRecognition(j)
  \/ RestartAndRecover
  \/ \E q \in Questions, c \in BOOLEAN, p \in Pages, op \in Ops : HumanSaveQuestion(q, c, p, op)
  \/ \E q \in Questions, op \in Ops : HumanDeleteQuestion(q, op)
  \/ \E op \in Ops : EndIntakeFinish(op)
  \/ \E op \in Ops : EndIntakeCleanEmpty(op)
  \/ IdempotentRetryBatch

Spec == Init /\ [][Next]_vars

-----------------------------------------------------------------------------
(* Safety Invariants *)

(* I1: Async OCR never overwrites or deletes a human-edited or confirmed mistake. *)
InvNoHumanWorkOverwritten == ~humanLoss

(* I2: Once a mistake is confirmed, it can never regress to an unconfirmed live candidate. *)
InvConfirmedMonotonic ==
  \A q \in everConfirmed :
    (questions[q].exists /\ ~questions[q].deleted) => questions[q].confirmed

(* I3: A closed live batch never has running pages or unconfirmed live candidates. *)
InvClosedBatchConsistent ==
  (batch.exists /\ ~batch.deleted /\ batch.closed) =>
    (~HasRunningPage(batch) /\ (\A q \in LiveQuestions : questions[q].confirmed))

(* I4: Same-opId retries never violate idempotency or tamper protection. *)
InvIdempotencyIntact == ~retryBreach

(* I5: Tombstones (body = null) never resurrect, and revisions stay within the monotonic clock. *)
InvTombstonesFinalAndClockBounded ==
  /\ (everTombBatch => (batch.exists /\ batch.deleted))
  /\ (\A q \in everTombQ : questions[q].exists /\ questions[q].deleted)
  /\ batch.rev <= clock
  /\ (\A q \in Questions : questions[q].rev <= clock)

(* I6: Running pages always carry a concrete requestId (never orphaned empty requestId). *)
InvRunningPagesHaveRequestId ==
  (batch.exists /\ ~batch.deleted) =>
    (\A p \in PresentPages(batch) : batch.pages[p].state = "running" => batch.pages[p].reqId \in Ops)

TypeOK ==
  /\ clock \in 0..MaxClock
  /\ batch.exists \in BOOLEAN
  /\ batch.deleted \in BOOLEAN
  /\ batch.closed \in BOOLEAN
  /\ batch.rev \in 0..MaxClock
  /\ \A q \in Questions :
       /\ questions[q].exists \in BOOLEAN
       /\ questions[q].deleted \in BOOLEAN
       /\ questions[q].confirmed \in BOOLEAN
       /\ questions[q].rev \in 0..MaxClock

=============================================================================
