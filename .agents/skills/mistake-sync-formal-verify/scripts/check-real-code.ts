/**
 * Bounded real-code state-space explorer for `MistakeStore` (`plugins/dsh-study/src/student/mistakes/store.ts`).
 *
 * Drives the real SQLite-backed `MistakeStore` through systematic interleavings of batch creation,
 * photo uploads, whole-paper recognition, concurrent human edits/confirmations/deletions,
 * retries, crashes/recoveries, and intake closing, asserting the same 6 safety invariants
 * checked by `spec/MistakeSyncProtocol.tla`.
 */

import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { captureSchema, mistakeSchema, type Capture, type Mistake } from '../../../../plugins/dsh-study/src/student/mistakes/schema.ts'
import { beginWorkspace, finishWorkspace } from '../../../../plugins/dsh-study/src/student/records/upgrade.ts'
import { ensureDirectories } from '../../../../plugins/dsh-study/src/student/records/directory.ts'
import { WorkbookStore } from '../../../../plugins/dsh-study/src/student/workbooks/store.ts'
import { KnowledgePointCatalog } from '../../../../plugins/dsh-study/src/student/knowledge/catalog.ts'
import { MistakeStore } from '../../../../plugins/dsh-study/src/student/mistakes/store.ts'

// Two distinct valid 1x1 PNG buffers (different pixel colors -> different SHA-256 digests).
const PNG_P1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const PNG_P2 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

const BATCH_ID = 'b1'
const MAX_DEPTH = 6

type JobRecord = {
  reqId: string
  previous: Array<{ key: string; revision: number }>
}

type Action =
  | { kind: 'createBatch' }
  | { kind: 'uploadPage'; pageId: 'p1' | 'p2' }
  | { kind: 'startRecognition' }
  | { kind: 'completeRecognition'; jobIndex: number; newQ: 'q1' | 'q2'; pageId: 'p1' | 'p2' }
  | { kind: 'failRecognition'; jobIndex: number }
  | { kind: 'restartRecover' }
  | { kind: 'humanSave'; qId: 'q1' | 'q2'; confirm: boolean; pageId: 'p1' | 'p2' }
  | { kind: 'humanDelete'; qId: 'q1' | 'q2' }
  | { kind: 'endFinish' }
  | { kind: 'endCleanEmpty' }

interface StateMeta {
  batchState: 'absent' | 'open' | 'closed' | 'tombstone'
  pages: Set<'p1' | 'p2'>
  hasRunning: boolean
  jobs: number
  qState: Record<'q1' | 'q2', 'absent' | 'unconfirmed' | 'confirmed' | 'tombstone'>
}

interface TraceResult {
  fingerprint: string
  ok: boolean
  meta?: StateMeta
}

function makeQuestion(id: string, confirmed: boolean, pageId: string, stemSuffix: string): Mistake {
  return mistakeSchema.parse({
    id,
    batchId: BATCH_ID,
    number: id === 'q1' ? '1' : '2',
    stem: `Question ${id} ${stemSuffix}`,
    answer: '42',
    reference: '42',
    judgment: 'wrong',
    note: '',
    grading: 'teacher',
    confirmed,
    regions: [{ pageId, x: 0.1, y: 0.1, width: 0.5, height: 0.3 }],
    links: [],
  })
}

function openMistakes(db: DatabaseSync, workspace: string) {
  const { initialized } = beginWorkspace(db)
  ensureDirectories(db)
  WorkbookStore.openRows(db, new KnowledgePointCatalog(db))
  const store = new MistakeStore(db, workspace)
  finishWorkspace(db, initialized)
  return store
}

function readClock(db: DatabaseSync): number {
  return Number(db.prepare('SELECT value FROM mistake_clock WHERE id=1').get()!.value)
}

function failWithTrace(trace: Action[], invariant: string, detail: string): never {
  console.error(`\n[REAL-CODE VERIFICATION FAILED] ${invariant}`)
  console.error(`Detail: ${detail}`)
  console.error('Shortest counterexample trace:')
  trace.forEach((step, idx) => {
    console.error(`  ${idx + 1}. ${JSON.stringify(step)}`)
  })
  process.exit(1)
}

function canAttempt(meta: StateMeta, action: Action): boolean {
  if (action.kind === 'createBatch') return meta.batchState === 'absent'
  if (meta.batchState === 'absent' || meta.batchState === 'tombstone') return false
  if (action.kind === 'uploadPage') {
    return meta.batchState === 'open' && !meta.hasRunning && !meta.pages.has(action.pageId)
  }
  if (action.kind === 'startRecognition') {
    return meta.batchState === 'open' && meta.pages.size > 0 && !meta.hasRunning
  }
  if (action.kind === 'completeRecognition') {
    return meta.jobs > action.jobIndex && meta.pages.has(action.pageId) && meta.qState[action.newQ] === 'absent'
  }
  if (action.kind === 'failRecognition') return meta.jobs > action.jobIndex
  if (action.kind === 'restartRecover') return meta.jobs > 0
  if (action.kind === 'humanSave') {
    if (!meta.pages.has(action.pageId)) return false
    const qs = meta.qState[action.qId]
    if (qs === 'tombstone') return false
    if (qs === 'confirmed' && !action.confirm) return false
    if (meta.batchState === 'closed' && (qs === 'absent' || !action.confirm)) return false
    return true
  }
  if (action.kind === 'humanDelete') {
    const qs = meta.qState[action.qId]
    return qs === 'unconfirmed' || qs === 'confirmed'
  }
  if (action.kind === 'endFinish') {
    const anyUnconfirmed = meta.qState.q1 === 'unconfirmed' || meta.qState.q2 === 'unconfirmed'
    return meta.batchState === 'open' && !meta.hasRunning && !anyUnconfirmed
  }
  if (action.kind === 'endCleanEmpty') {
    const anyLiveQ = meta.qState.q1 === 'unconfirmed' || meta.qState.q1 === 'confirmed' || meta.qState.q2 === 'unconfirmed' || meta.qState.q2 === 'confirmed'
    return meta.batchState === 'open' && meta.pages.size === 0 && !anyLiveQ
  }
  return false
}

async function replayAndCheck(trace: Action[]): Promise<TraceResult> {
  const workspace = mkdtempSync(join(tmpdir(), 'dsh-mistake-fv-'))
  const db = new DatabaseSync(':memory:')
  try {
    const store = openMistakes(db, workspace)
    const jobs: JobRecord[] = []
    const humanTouched = new Set<string>()
    const everConfirmed = new Set<string>()
    let everTombBatch = false
    const everTombQ = new Set<string>()
    let prevClock = 0
    let opSeq = 0
    const lastOp = new Map<string, { opId: string; input: unknown }>()
    const nextOp = (tag: string) => `${tag}-${++opSeq}`

    const snapshotState = () => {
      const batchRow = store.row(`batch/${BATCH_ID}`)
      const qRows = (['q1', 'q2'] as const).map(id => store.row(`question/${id}`))
      const batchVal = batchRow?.value ? captureSchema.parse(batchRow.value) : null
      const qVals = qRows.map(r => (r?.value ? mistakeSchema.parse(r.value) : null))
      return { clock: readClock(db), batchRow, batchVal, qRows, qVals }
    }

    const assertInvariants = async (stepTrace: Action[], runNegativeProbes: boolean) => {
      const { clock, batchRow, batchVal, qRows, qVals } = snapshotState()

      // I5a: Monotonic clock & bounded revisions
      if (clock < prevClock) {
        failWithTrace(stepTrace, 'I5 (ClockMonotonic)', `clock regressed from ${prevClock} to ${clock}`)
      }
      prevClock = clock
      if (batchRow && batchRow.revision > clock) {
        failWithTrace(stepTrace, 'I5 (ClockBound)', `batch revision ${batchRow.revision} > clock ${clock}`)
      }
      for (const qr of qRows) {
        if (qr && qr.revision > clock) {
          failWithTrace(stepTrace, 'I5 (ClockBound)', `${qr.key} revision ${qr.revision} > clock ${clock}`)
        }
      }

      // I5b: Tombstones never resurrect
      if (batchRow && batchRow.value === null) everTombBatch = true
      if (everTombBatch && batchRow?.value !== null) {
        failWithTrace(stepTrace, 'I5 (TombstoneFinal)', 'batch/b1 resurrected after becoming a tombstone')
      }
      for (let i = 0; i < qRows.length; i++) {
        const qId = i === 0 ? 'q1' : 'q2'
        if (qRows[i] && qRows[i]!.value === null) everTombQ.add(qId)
        if (everTombQ.has(qId) && qRows[i]?.value !== null) {
          failWithTrace(stepTrace, 'I5 (TombstoneFinal)', `question/${qId} resurrected after tombstone`)
        }
      }

      // I2: Confirmed questions never regress to unconfirmed
      for (let i = 0; i < qVals.length; i++) {
        const q = qVals[i]
        if (q?.confirmed) everConfirmed.add(q.id)
        if (q && everConfirmed.has(q.id) && !q.confirmed) {
          failWithTrace(stepTrace, 'I2 (ConfirmedMonotonic)', `question/${q.id} regressed from confirmed to unconfirmed`)
        }
      }

      // I3: Closed live batch never has running pages or unconfirmed live questions
      if (batchVal?.closed) {
        if (batchVal.pages.some(p => p.state === 'running')) {
          failWithTrace(stepTrace, 'I3 (ClosedBatchConsistent)', 'closed batch still has a running page')
        }
        const liveUnconfirmed = store.questions(BATCH_ID).filter(q => !q.confirmed)
        if (liveUnconfirmed.length > 0) {
          failWithTrace(stepTrace, 'I3 (ClosedBatchConsistent)', `closed batch has unconfirmed live question(s): ${liveUnconfirmed.map(q => q.id).join(',')}`)
        }
      }

      // I6: Running pages always carry a non-empty requestId
      if (batchVal) {
        for (const p of batchVal.pages) {
          if (p.state === 'running' && !p.requestId) {
            failWithTrace(stepTrace, 'I6 (RunningRequestId)', `running page ${p.id} has empty requestId`)
          }
        }
      }

      if (!runNegativeProbes) return

      // Negative boundary probes (must reject without mutating state or clock):
      // Probe I4: Idempotent retry & tamper rejection on last recorded op for batch/b1
      const recordedBatchOp = lastOp.get(`batch/${BATCH_ID}`)
      if (recordedBatchOp && batchRow && batchRow.operationId === recordedBatchOp.opId) {
        const clockBefore = readClock(db)
        const retryRow = store.write(`batch/${BATCH_ID}`, 99999, recordedBatchOp.opId, recordedBatchOp.input, () => {
          throw new Error('idempotent retry must not invoke change callback')
        })
        if (readClock(db) !== clockBefore || retryRow.revision !== batchRow.revision) {
          failWithTrace(stepTrace, 'I4 (IdempotentRetry)', 'retrying same operationId + payload changed clock or revision')
        }
        let tamperedAccepted = false
        try {
          store.write(`batch/${BATCH_ID}`, batchRow.revision, recordedBatchOp.opId, { tampered: true }, () => batchVal)
          tamperedAccepted = true
        } catch {
          // Expected conflict
        }
        if (tamperedAccepted || readClock(db) !== clockBefore) {
          failWithTrace(stepTrace, 'I4 (TamperReject)', 'same operationId with modified payload was accepted or changed clock')
        }
      }

      // Probe I5: Tombstone write with fresh opId must be rejected
      if (batchRow && batchRow.value === null) {
        const clockBefore = readClock(db)
        let resurrected = false
        try {
          store.write(`batch/${BATCH_ID}`, batchRow.revision, 'probe-resurrect', { probe: true }, () =>
            captureSchema.parse({ id: BATCH_ID, title: 'T', subject: 'math', date: '2026-12-20', closed: false, pages: [] }),
          )
          resurrected = true
        } catch {
          // Expected conflict
        }
        if (resurrected || readClock(db) !== clockBefore) {
          failWithTrace(stepTrace, 'I5 (TombstoneReject)', 'write to tombstoned batch succeeded or moved clock')
        }
      }

      // Probe I3: endIntake('finish') must reject when running or unconfirmed candidates exist
      if (batchRow && batchVal && !batchVal.closed) {
        const hasRunning = batchVal.pages.some(p => p.state === 'running')
        const hasUnconfirmed = store.questions(BATCH_ID).some(q => !q.confirmed)
        if (hasRunning || hasUnconfirmed) {
          const clockBefore = readClock(db)
          let closedEarly = false
          try {
            store.endIntake({ action: 'finish', id: BATCH_ID, revision: batchRow.revision, operationId: 'probe-finish' })
            closedEarly = true
          } catch {
            // Expected conflict
          }
          if (closedEarly || readClock(db) !== clockBefore) {
            failWithTrace(stepTrace, 'I3 (BlockPrematureFinish)', `endIntake(finish) succeeded while hasRunning=${hasRunning}, hasUnconfirmed=${hasUnconfirmed}`)
          }
        }
        // Probe I3: endIntake('clean-empty') must reject when pages or questions exist
        if (batchVal.pages.length > 0 || store.questions(BATCH_ID).length > 0) {
          const clockBefore = readClock(db)
          let deletedNonEmpty = false
          try {
            store.endIntake({ action: 'clean-empty', id: BATCH_ID, revision: batchRow.revision, operationId: 'probe-clean' })
            deletedNonEmpty = true
          } catch {
            // Expected conflict
          }
          if (deletedNonEmpty || readClock(db) !== clockBefore) {
            failWithTrace(stepTrace, 'I3 (BlockNonEmptyClean)', 'endIntake(clean-empty) succeeded on a non-empty batch')
          }
        }
      }

      // Probe I6: upload during running recognition must reject
      if (batchVal && !batchVal.closed && batchVal.pages.some(p => p.state === 'running') && !batchVal.pages.some(p => p.id === 'p2')) {
        const clockBefore = readClock(db)
        let uploadedDuringRun = false
        try {
          await store.upload(BATCH_ID, 'p2', PNG_P2)
          uploadedDuringRun = true
        } catch {
          // Expected conflict
        }
        if (uploadedDuringRun || readClock(db) !== clockBefore) {
          failWithTrace(stepTrace, 'I6 (BlockUploadWhileRunning)', 'upload succeeded while recognition was running')
        }
      }
    }

    for (let i = 0; i < trace.length; i++) {
      const action = trace[i]!
      const prefix = trace.slice(0, i + 1)
      const isLast = i === trace.length - 1
      const { batchRow, batchVal } = snapshotState()

      if (action.kind === 'createBatch') {
        if (batchRow) return { fingerprint: '', ok: false }
        const opId = nextOp('create')
        const input = { action: 'create', id: BATCH_ID }
        store.write(`batch/${BATCH_ID}`, 0, opId, input, () =>
          captureSchema.parse({ id: BATCH_ID, title: 'Paper 1', subject: 'math', date: '2026-12-20', closed: false, pages: [] }),
        )
        lastOp.set(`batch/${BATCH_ID}`, { opId, input })
      } else if (action.kind === 'uploadPage') {
        if (!batchVal || batchVal.closed || batchVal.pages.some(p => p.id === action.pageId || p.state === 'running')) {
          return { fingerprint: '', ok: false }
        }
        await store.upload(BATCH_ID, action.pageId, action.pageId === 'p1' ? PNG_P1 : PNG_P2)
      } else if (action.kind === 'startRecognition') {
        if (!batchRow || !batchVal || batchVal.closed || !batchVal.pages.length || batchVal.pages.some(p => p.state === 'running')) {
          return { fingerprint: '', ok: false }
        }
        const liveQuestions = store.questions(BATCH_ID)
        const hasHuman = liveQuestions.some(q => q.confirmed || humanTouched.has(q.id))
        let previous: Array<{ key: string; revision: number }>
        try {
          previous = store.recognitionCandidates(BATCH_ID)
        } catch {
          if (!hasHuman) {
            failWithTrace(prefix, 'I1 (FalseConflict)', 'recognitionCandidates threw conflict even though no question was human-touched or confirmed')
          }
          return { fingerprint: '', ok: false }
        }
        if (hasHuman) {
          failWithTrace(prefix, 'I1 (AllowReRecognizeOverHuman)', 'recognitionCandidates allowed re-recognition over human-edited or confirmed question')
        }
        const opId = nextOp('rec')
        const input = { action: 'recognize-paper', id: BATCH_ID, operationId: opId }
        const nextBatch: Capture = {
          ...batchVal,
          pages: batchVal.pages.map(p => ({ ...p, state: 'running' as const, error: '', requestId: opId })),
        }
        store.write(`batch/${BATCH_ID}`, batchRow.revision, opId, input, () => nextBatch)
        lastOp.set(`batch/${BATCH_ID}`, { opId, input })
        jobs.push({ reqId: opId, previous })
      } else if (action.kind === 'completeRecognition') {
        const job = jobs[action.jobIndex]
        if (!job || !batchVal || !batchVal.pages.some(p => p.id === action.pageId)) {
          return { fingerprint: '', ok: false }
        }
        const existingNewQ = store.row(`question/${action.newQ}`)
        if (existingNewQ) return { fingerprint: '', ok: false }

        const liveBefore = store.questions(BATCH_ID)
        const humanIdsBefore = liveBefore.filter(q => q.confirmed || humanTouched.has(q.id)).map(q => q.id)
        const prevMap = new Map(job.previous.map(p => [p.key, p.revision]))
        const divergedFromSnapshot =
          liveBefore.length !== job.previous.length
          || liveBefore.some(q => {
            const key = `question/${q.id}`
            return q.confirmed || prevMap.get(key) !== store.row(key)?.revision
          })
        const candidate = makeQuestion(action.newQ, false, action.pageId, `ocr-${job.reqId}`)
        let succeeded = false
        try {
          store.completeRecognition(BATCH_ID, job.reqId, [candidate], job.previous)
          succeeded = true
        } catch {
          // Expected when batch closed, pages changed, or questions were edited/confirmed
        }
        jobs.splice(action.jobIndex, 1)
        if (succeeded) {
          const liveAfterIds = new Set(store.questions(BATCH_ID).map(q => q.id))
          for (const hid of humanIdsBefore) {
            if (!liveAfterIds.has(hid)) {
              failWithTrace(prefix, 'I1 (NoHumanWorkOverwritten)', `completeRecognition deleted human-edited/confirmed question/${hid}`)
            }
          }
          if (divergedFromSnapshot || humanIdsBefore.length > 0) {
            failWithTrace(prefix, 'I1 (NoHumanWorkOverwritten)', 'completeRecognition committed OCR candidates after human edit/addition diverged from pre-recognition snapshot')
          }
          if (batchVal.closed) {
            failWithTrace(prefix, 'I3 (CompleteOnClosedBatch)', 'completeRecognition succeeded on a closed batch')
          }
        }
      } else if (action.kind === 'failRecognition') {
        const job = jobs[action.jobIndex]
        if (!job) return { fingerprint: '', ok: false }
        jobs.splice(action.jobIndex, 1)
        if (batchRow && batchVal && !batchVal.closed && batchVal.pages.some(p => p.requestId === job.reqId)) {
          const nextBatch: Capture = {
            ...batchVal,
            pages: batchVal.pages.map(p => (p.requestId === job.reqId ? { ...p, state: 'failed' as const, error: 'failed' } : p)),
          }
          store.write(batchRow.key, batchRow.revision, nextOp('fail'), {}, () => nextBatch)
        }
      } else if (action.kind === 'restartRecover') {
        if (!jobs.length) return { fingerprint: '', ok: false }
        jobs.length = 0
        store.recover()
        const afterRecover = store.row(`batch/${BATCH_ID}`)
        if (afterRecover?.value) {
          const b = captureSchema.parse(afterRecover.value)
          if (b.pages.some(p => p.state === 'running')) {
            const nextBatch: Capture = {
              ...b,
              pages: b.pages.map(p => (p.state === 'running' ? { ...p, state: 'failed' as const, error: 'interrupted' } : p)),
            }
            store.write(afterRecover.key, afterRecover.revision, nextOp('recover'), {}, () => nextBatch)
          }
        }
      } else if (action.kind === 'humanSave') {
        if (!batchVal) return { fingerprint: '', ok: false }
        if (!batchVal.pages.some(p => p.id === action.pageId)) return { fingerprint: '', ok: false }
        const qKey = `question/${action.qId}`
        const oldRow = store.row(qKey)
        if (oldRow?.value === null) return { fingerprint: '', ok: false }
        const oldQ = oldRow?.value ? mistakeSchema.parse(oldRow.value) : null
        if (oldQ?.confirmed && !action.confirm) return { fingerprint: '', ok: false }
        if (batchVal.closed && (!oldQ || !action.confirm)) return { fingerprint: '', ok: false }
        const opId = nextOp('save')
        const nextQ = makeQuestion(action.qId, action.confirm, action.pageId, `human-${opId}`)
        const input = { action: 'save', revision: oldRow?.revision ?? 0, operationId: opId, question: nextQ }
        store.write(qKey, oldRow?.revision ?? 0, opId, input, () => nextQ)
        humanTouched.add(action.qId)
        if (action.confirm) everConfirmed.add(action.qId)
        store.cleanup(BATCH_ID)
      } else if (action.kind === 'humanDelete') {
        if (!batchVal) return { fingerprint: '', ok: false }
        const qKey = `question/${action.qId}`
        const oldRow = store.row(qKey)
        if (!oldRow?.value) return { fingerprint: '', ok: false }
        const opId = nextOp('del')
        const input = { action: 'delete', id: action.qId, revision: oldRow.revision, operationId: opId }
        store.write(qKey, oldRow.revision, opId, input, () => null)
        store.cleanup(BATCH_ID)
      } else if (action.kind === 'endFinish') {
        if (!batchRow || !batchVal || batchVal.closed) return { fingerprint: '', ok: false }
        if (batchVal.pages.some(p => p.state === 'running') || store.questions(BATCH_ID).some(q => !q.confirmed)) {
          return { fingerprint: '', ok: false }
        }
        const opId = nextOp('finish')
        const cmd = { action: 'finish' as const, id: BATCH_ID, revision: batchRow.revision, operationId: opId }
        store.endIntake(cmd)
        lastOp.set(`batch/${BATCH_ID}`, { opId, input: cmd })
      } else if (action.kind === 'endCleanEmpty') {
        if (!batchRow || !batchVal || batchVal.pages.length > 0 || store.questions(BATCH_ID).length > 0) {
          return { fingerprint: '', ok: false }
        }
        const opId = nextOp('clean')
        const cmd = { action: 'clean-empty' as const, id: BATCH_ID, revision: batchRow.revision, operationId: opId }
        store.endIntake(cmd)
        lastOp.set(`batch/${BATCH_ID}`, { opId, input: cmd })
      }

      await assertInvariants(prefix, isLast)
    }

    const final = snapshotState()
    const fp = JSON.stringify({
      batch: final.batchRow === undefined
        ? 'absent'
        : final.batchVal === null
          ? 'tombstone'
          : {
              closed: final.batchVal.closed,
              pages: final.batchVal.pages.map(p => `${p.id}:${p.state}:${p.requestId ? 'req' : ''}`),
            },
      qs: final.qRows.map((r, idx) => {
        const v = final.qVals[idx]
        if (!r) return 'absent'
        if (!v) return 'tombstone'
        return {
          c: v.confirmed,
          h: humanTouched.has(v.id),
          p: v.regions[0]?.pageId ?? null,
        }
      }),
      jobs: jobs.length,
    })

    const qStatus = (idx: number): 'absent' | 'unconfirmed' | 'confirmed' | 'tombstone' => {
      const r = final.qRows[idx]
      const v = final.qVals[idx]
      if (!r) return 'absent'
      if (!v) return 'tombstone'
      return v.confirmed ? 'confirmed' : 'unconfirmed'
    }

    const meta: StateMeta = {
      batchState: final.batchRow === undefined
        ? 'absent'
        : final.batchVal === null
          ? 'tombstone'
          : final.batchVal.closed
            ? 'closed'
            : 'open',
      pages: new Set((final.batchVal?.pages.map(p => p.id) ?? []) as Array<'p1' | 'p2'>),
      hasRunning: Boolean(final.batchVal?.pages.some(p => p.state === 'running')),
      jobs: jobs.length,
      qState: { q1: qStatus(0), q2: qStatus(1) },
    }
    return { fingerprint: fp, ok: true, meta }
  } finally {
    db.close()
    rmSync(workspace, { recursive: true, force: true })
  }
}

const ALL_ACTIONS: Action[] = [
  { kind: 'createBatch' },
  { kind: 'uploadPage', pageId: 'p1' },
  { kind: 'uploadPage', pageId: 'p2' },
  { kind: 'startRecognition' },
  { kind: 'completeRecognition', jobIndex: 0, newQ: 'q1', pageId: 'p1' },
  { kind: 'completeRecognition', jobIndex: 0, newQ: 'q2', pageId: 'p1' },
  { kind: 'failRecognition', jobIndex: 0 },
  { kind: 'restartRecover' },
  { kind: 'humanSave', qId: 'q1', confirm: false, pageId: 'p1' },
  { kind: 'humanSave', qId: 'q1', confirm: true, pageId: 'p1' },
  { kind: 'humanSave', qId: 'q1', confirm: true, pageId: 'p2' },
  { kind: 'humanSave', qId: 'q2', confirm: true, pageId: 'p1' },
  { kind: 'humanDelete', qId: 'q1' },
  { kind: 'endFinish' },
  { kind: 'endCleanEmpty' },
]

async function main() {
  const startMs = Date.now()
  const visited = new Set<string>()
  const initial = await replayAndCheck([])
  visited.add(initial.fingerprint)
  const queue: Array<{ trace: Action[]; meta: StateMeta }> = [{ trace: [], meta: initial.meta! }]
  let exploredTraces = 0
  let validTransitions = 0

  while (queue.length > 0) {
    const { trace, meta } = queue.shift()!
    if (trace.length >= MAX_DEPTH) continue
    for (const action of ALL_ACTIONS) {
      if (!canAttempt(meta, action)) continue
      const nextTrace = [...trace, action]
      exploredTraces++
      const res = await replayAndCheck(nextTrace)
      if (!res.ok) continue
      validTransitions++
      if (!visited.has(res.fingerprint)) {
        visited.add(res.fingerprint)
        queue.push({ trace: nextTrace, meta: res.meta! })
      }
    }
  }

  // Explicitly verify deep 7-step two-round recognition + concurrent human edit/confirm races
  // (beyond BFS MAX_DEPTH=6) so deleting a human-confirmed OCR candidate from `previous` is always covered.
  const deepRaces: Action[][] = [
    [
      { kind: 'createBatch' },
      { kind: 'uploadPage', pageId: 'p1' },
      { kind: 'startRecognition' },
      { kind: 'completeRecognition', jobIndex: 0, newQ: 'q1', pageId: 'p1' },
      { kind: 'startRecognition' },
      { kind: 'humanSave', qId: 'q1', confirm: true, pageId: 'p1' },
      { kind: 'completeRecognition', jobIndex: 0, newQ: 'q2', pageId: 'p1' },
    ],
    [
      { kind: 'createBatch' },
      { kind: 'uploadPage', pageId: 'p1' },
      { kind: 'startRecognition' },
      { kind: 'completeRecognition', jobIndex: 0, newQ: 'q1', pageId: 'p1' },
      { kind: 'startRecognition' },
      { kind: 'humanSave', qId: 'q1', confirm: false, pageId: 'p1' },
      { kind: 'completeRecognition', jobIndex: 0, newQ: 'q2', pageId: 'p1' },
    ],
    [
      { kind: 'createBatch' },
      { kind: 'uploadPage', pageId: 'p1' },
      { kind: 'startRecognition' },
      { kind: 'completeRecognition', jobIndex: 0, newQ: 'q1', pageId: 'p1' },
      { kind: 'startRecognition' },
      { kind: 'humanDelete', qId: 'q1' },
      { kind: 'completeRecognition', jobIndex: 0, newQ: 'q2', pageId: 'p1' },
    ],
  ]
  for (const deepTrace of deepRaces) {
    exploredTraces++
    const res = await replayAndCheck(deepTrace)
    if (res.ok) validTransitions++
  }

  // Verify unserialized concurrent MistakeStore.upload() interleavings against real SQLite
  await verifyConcurrentUploadInvariants()

  const elapsedMs = Date.now() - startMs
  console.log(JSON.stringify({
    ok: true,
    target: 'plugins/dsh-study/src/student/mistakes/store.ts',
    maxDepth: MAX_DEPTH,
    distinctStates: visited.size,
    validTransitions,
    exploredTraces,
    invariantsChecked: ['I1', 'I2', 'I3', 'I4', 'I5', 'I6'],
    elapsedMs,
  }, null, 2))
}

async function verifyConcurrentUploadInvariants(): Promise<void> {
  const workspace = mkdtempSync(join(tmpdir(), 'dsh-mistake-fv-conc-'))
  const db = new DatabaseSync(':memory:')
  try {
    const store = openMistakes(db, workspace)
    const b1 = captureSchema.parse({ id: 'b-conc', title: 'Concurrent', subject: 'math', date: '2026-12-22', closed: false, pages: [] })
    store.write('batch/b-conc', 0, 'create-conc', b1, () => b1)

    // 1. Two concurrent uploads of distinct pages must preserve both pages
    await Promise.all([store.upload('b-conc', 'p1', PNG_P1), store.upload('b-conc', 'p2', PNG_P2)])
    const ids = store.batch('b-conc').pages.map(p => p.id).sort()
    if (ids.join(',') !== 'p1,p2') {
      failWithTrace([], 'I6 (ConcurrentUploadNoLostPage)', `expected pages p1,p2 after concurrent uploads, got ${ids.join(',')}`)
    }

    // 2. Concurrent upload while recognition starts mid-flight must reject without clearing running state
    const runUpload = store.upload('b-conc', 'p3', PNG_P1)
    const runRow = store.row('batch/b-conc')!, runBatch = store.batch('b-conc')
    store.write(runRow.key, runRow.revision, 'rec-conc', {}, () => ({
      ...runBatch,
      pages: runBatch.pages.map(p => ({ ...p, state: 'running' as const, requestId: 'rec-conc' })),
    }))
    let acceptedDuringRun = false
    try { await runUpload; acceptedDuringRun = true } catch {}
    if (acceptedDuringRun || !store.batch('b-conc').pages.every(p => p.state === 'running')) {
      failWithTrace([], 'I6 (ConcurrentUploadDuringRun)', 'concurrent upload succeeded or cleared running state')
    }

    // 3. Concurrent upload while batch finishes mid-flight must reject without reopening closed/tombstoned batch
    const b2 = captureSchema.parse({ id: 'b-fin', title: 'FinishRace', subject: 'math', date: '2026-12-22', closed: false, pages: [] })
    store.write('batch/b-fin', 0, 'create-fin', b2, () => b2)
    const closeUpload = store.upload('b-fin', 'p1', PNG_P1)
    const finRow = store.row('batch/b-fin')!
    store.endIntake({ action: 'finish', id: 'b-fin', revision: finRow.revision, operationId: 'finish-fin' })
    let acceptedAfterClose = false
    try { await closeUpload; acceptedAfterClose = true } catch {}
    if (acceptedAfterClose || store.row('batch/b-fin')?.value !== null) {
      failWithTrace([], 'I3 (ConcurrentUploadDuringFinish)', 'concurrent upload succeeded or resurrected finished empty batch')
    }
  } finally {
    db.close()
    rmSync(workspace, { recursive: true, force: true })
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
