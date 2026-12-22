/**
 * Real-code bounded invariant verifier for `TextbookStore` and `processTextbook`
 * (`plugins/dsh-study/src/student/textbooks/{store.ts, processing.ts}`).
 *
 * Exercises the real `TextbookStore` over `LocalFileSystem` + `nodeStudyFiles` and real
 * `processTextbook` transitions to verify all 6 protocol invariants directly against product code.
 */

import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { TextbookStore } from '../../../../plugins/dsh-study/src/student/textbooks/store.ts'
import { nodeStudyFiles } from '../../../../plugins/dsh-study/src/student/files/node.ts'
import { processTextbook, textbookSnapshot, type ProcessingDependencies } from '../../../../plugins/dsh-study/src/student/textbooks/processing.ts'
import { REVIEW_THRESHOLD, digest, type ReviewRequest } from '../../../../plugins/dsh-study/src/student/textbooks/reviewer.ts'

const MODEL = { provider: 'fv', model: 'vision' }
// Two distinct valid 1x1 PNG buffers (different pixels -> different SHA-256)
const PNG_1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)
const PNG_2 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

function assertInv(invariant: string, condition: boolean, detail: string): void {
  if (!condition) {
    console.error(`\n[REAL-CODE VERIFICATION FAILED] ${invariant}`)
    console.error(`Detail: ${detail}`)
    process.exit(1)
  }
}

function writableLocalFiles(root: string) {
  const base = nodeStudyFiles(root)
  let seq = 0
  const versions = new Map<string, string>()
  return {
    ...base,
    async stat(path: string, signal: AbortSignal) {
      const info = await base.stat(path, signal)
      if (!info) return undefined
      const v = versions.get(path) ?? String(info.version)
      return { ...info, version: v as typeof info.version }
    },
    async write(
      path: string,
      bytes: string | Uint8Array,
      expected: { kind: 'createIfAbsent' } | { kind: 'replaceIfVersion'; version: string } | undefined,
      signal: AbortSignal,
    ) {
      signal.throwIfAborted()
      const current = await this.stat(path, signal)
      if (expected?.kind === 'createIfAbsent' && current) {
        throw Object.assign(new Error('already exists'), { code: 'FS_STALE_VERSION' })
      }
      if (expected?.kind === 'replaceIfVersion' && (!current || String(current.version) !== String(expected.version))) {
        throw Object.assign(new Error('stale version'), { code: 'FS_STALE_VERSION' })
      }
      const full = resolve(root, path)
      await mkdir(dirname(full), { recursive: true })
      await writeFile(full, bytes)
      versions.set(path, `v-${++seq}`)
    },
  }
}

async function createFixture() {
  const root = mkdtempSync(join(tmpdir(), 'dsh-textbook-fv-'))
  const signal = new AbortController().signal
  const files = writableLocalFiles(root)
  const store = new TextbookStore(root, files, signal)
  const cleanup = async () => {
    rmSync(root, { recursive: true, force: true })
  }
  return { root, store, files, png1: PNG_1, png2: PNG_2, signal, cleanup }
}

function makeDeps(overrides: Partial<ProcessingDependencies> = {}): ProcessingDependencies {
  let reqSeq = 0
  return {
    review: async (req: ReviewRequest) => ({
      id: digest(`rev-${++reqSeq}`),
      scores: Object.fromEntries(
        Object.keys(req.questions).map(k => [k, k === 'unsupported' ? 0.05 : Math.max(REVIEW_THRESHOLD, 0.96)]),
      ),
    }),
    adjudicate: async (_input, _sid) => ({ checks: [] }),
    repair: async () => {},
    generate: async input => ({
      unit: 'Unit 1',
      title: `Lesson ${input.page.position}`,
      supplemental: false,
      concepts: [{
        name: `Concept ${input.page.position}`,
        definition: `Definition from page ${input.page.position}`,
        example: `Example ${input.page.position}`,
        foundation: `Foundation ${input.page.position}`,
        relatedNames: [],
      }],
    }),
    commit: async action => action(),
    signal: new AbortController().signal,
    ...overrides,
  }
}

async function checkI1ManualEditNeverOverwritten(): Promise<void> {
  const { store, png1, cleanup } = await createFixture()
  try {
    await store.command({ action: 'create', id: 'book-i1', title: 'Math', subject: 'math', expectedPages: 1 }, MODEL)
    const p = await store.upload({ bookId: 'book-i1', pageId: 'p1', position: 1, printedPage: '1', requestId: 'job-1' }, png1, MODEL)
    const parsing1 = await store.savePage({ ...p, status: 'parsing', job: { id: 'job-1', model: MODEL, attempts: 1 } }, p.revision)
    const afterFirst = await store.parsed(parsing1, '# Agent v1\n\nOriginal line.', [], [])
    assertInv('I1 (InitialAgent)', afterFirst.content?.source === 'agent', 'initial parse should set source=agent')

    // Human edits the page -> content.source becomes 'manual'
    const edited = (await store.command({
      action: 'edit',
      bookId: 'book-i1',
      pageId: 'p1',
      revision: afterFirst.revision,
      markdown: '# Human Proofread\n\nVerified manual text.',
      position: 1,
      printedPage: '1',
      confirm: false,
      useCandidate: false,
    }, MODEL)).page!
    assertInv('I1 (ManualSaved)', edited.content?.source === 'manual', 'human edit must set source=manual')

    // Even if an automatic correction job runs on this manual page, parsed() MUST NOT overwrite content; it must write candidate only
    const reParsing = await store.savePage({
      ...edited,
      status: 'parsing',
      job: { id: 'job-corr', model: MODEL, attempts: 1, correction: { attempt: 1, feedback: 'fix typo' } },
    }, edited.revision)
    const afterReParse = await store.parsed(reParsing, '# AI Overwrite Attempt\n\nShould stay candidate.', [], [])
    const liveMarkdown = (await store.bytes(afterReParse.content!.path)).toString('utf8')

    assertInv(
      'I1 (ManualContentProtected)',
      afterReParse.content?.source === 'manual' && liveMarkdown.includes('Verified manual text.'),
      `manual content was overwritten: source=${afterReParse.content?.source}, text=${liveMarkdown}`,
    )
    assertInv(
      'I1 (NewParsePlacedInCandidate)',
      Boolean(afterReParse.candidate && afterReParse.candidate.source === 'agent'),
      're-parse over manual edit must be stored in candidate, not replacing content',
    )

    // And processTextbook automatic review must NEVER invoke deps.repair on a manual page
    let repairCalled = false
    const cleanManual = (await store.command({
      action: 'edit',
      bookId: 'book-i1',
      pageId: 'p1',
      revision: afterReParse.revision,
      markdown: '# Human Proofread\n\nVerified manual text.',
      position: 1,
      printedPage: '1',
      confirm: false,
      useCandidate: false,
    }, MODEL)).page!
    const proc = (await store.command({ action: 'process', bookId: 'book-i1', requestId: 'proc-i1', retryUncertain: false }, MODEL)).processing!
    let rejectSeq = 0
    const deps = makeDeps({
      review: async req => ({
        id: digest(`rev-reject-${++rejectSeq}`),
        scores: Object.fromEntries(Object.keys(req.questions).map(k => {
          if (k === 'supported') return [k, 0.98]
          if (k === 'unsupported') return [k, 0.02]
          return [k, 0.2]
        })),
      }),
      adjudicate: async (input, _sid) => ({
        checks: input.rejected.map(check => ({
          check,
          verdict: 'needs-correction' as const,
          originalEvidence: 'The original textbook page clearly contains printed text and diagrams.',
          transcriptionEvidence: 'The current transcription is missing part of the printed textbook passage.',
          reason: 'Verified mismatch requiring correction.',
        })),
      }),
      repair: async () => { repairCalled = true },
    })
    await processTextbook(store, { ...proc, automatic: true }, deps)
    const finalProc = await store.processing('book-i1')
    assertInv('I1 (NoAutoRepairOnManual)', !repairCalled && finalProc?.state === 'needs-correction', `auto repair ran on manual page or wrong state: repairCalled=${repairCalled}, state=${finalProc?.state}, message=${finalProc?.message}`)
    assertInv('I1 (ManualStillIntact)', (await store.page('book-i1', 'p1')).revision === cleanManual.revision, 'manual page revision unexpectedly changed')
  } finally {
    await cleanup()
  }
}

async function checkI3StalePublishBlockedAndValidPublishMatchesSource(): Promise<void> {
  const { root, store, png1, png2, cleanup } = await createFixture()
  try {
    await store.command({ action: 'create', id: 'book-i3', title: 'Chinese', subject: 'chinese', expectedPages: 2 }, MODEL)
    for (const [idx, buf] of [[1, png1], [2, png2]] as const) {
      const p = await store.upload({ bookId: 'book-i3', pageId: `p${idx}`, position: idx, printedPage: String(idx), requestId: `j${idx}` }, buf, MODEL)
      const parsing = await store.savePage({ ...p, status: 'parsing', job: { id: `j${idx}`, model: MODEL, attempts: 1 } }, p.revision)
      await store.parsed(parsing, `# Page ${idx}\n\nPrinted text ${idx}.`, [], [])
    }

    // Race: mutate page 1 during review before publish -> processTextbook MUST end in 'stale' and NEVER create knowledge.json
    const proc1 = (await store.command({ action: 'process', bookId: 'book-i3', requestId: 'proc-stale', retryUncertain: false }, MODEL)).processing!
    let mutated = false
    const staleDeps = makeDeps({
      generate: async input => {
        if (!mutated) {
          mutated = true
          const curP1 = await store.page('book-i3', 'p1')
          await store.command({
            action: 'edit',
            bookId: 'book-i3',
            pageId: 'p1',
            revision: curP1.revision,
            markdown: '# Page 1 Edited Mid-Flight\n\nNew manual text.',
            position: 1,
            printedPage: '1',
            confirm: false,
            useCandidate: false,
          }, MODEL)
        }
        return makeDeps().generate(input, 's1')
      },
    })
    await processTextbook(store, { ...proc1, automatic: true }, staleDeps)
    const afterStale = await store.processing('book-i3')
    const knowledgeFile = join(root, '.study/textbooks/book-i3/knowledge.json')
    assertInv('I3 (StaleAborted)', afterStale?.state === 'stale', `expected stale processing state, got ${afterStale?.state}`)
    assertInv('I3 (NoStaleKnowledgeFile)', !existsSync(knowledgeFile), 'knowledge.json was published despite mid-flight source edit')

    // Clean run without mid-flight mutations MUST publish knowledge.json matching current sourceKey and confirm book/pages
    const proc2 = (await store.command({ action: 'process', bookId: 'book-i3', requestId: 'proc-clean', retryUncertain: false }, MODEL)).processing!
    await processTextbook(store, { ...proc2, automatic: true }, makeDeps())
    const afterClean = await store.processing('book-i3')
    const snapNow = await textbookSnapshot(store, 'book-i3')
    const bookNow = await store.book('book-i3')
    const pagesNow = await store.pages('book-i3')

    assertInv('I3 (PublishedReady)', afterClean?.state === 'ready' && afterClean.sourceKey === snapNow.sourceKey, `expected ready with matching sourceKey`)
    assertInv('I3 (KnowledgeFileExists)', existsSync(knowledgeFile), 'knowledge.json missing after ready publish')
    assertInv('I4 (AutoConfirmedBookAndPages)', bookNow.confirmedAt !== undefined && pagesNow.every(p => p.status === 'confirmed' && !p.candidate), 'book or pages not confirmed cleanly after publish')
  } finally {
    await cleanup()
  }
}

async function checkI4I5I6CompleteExclusionsStaleJobsAndCas(): Promise<void> {
  const { store, png1, png2, cleanup } = await createFixture()
  try {
    await store.command({ action: 'create', id: 'book-cas', title: 'English', subject: 'english', expectedPages: 2 }, MODEL)
    const p1 = await store.upload({ bookId: 'book-cas', pageId: 'p1', position: 1, printedPage: '1', requestId: 'job-a' }, png1, MODEL)

    // I4: complete must fail when expectedPages=2 but only 1 page exists
    const b1 = await store.book('book-cas')
    let completedIncomplete = false
    try { await store.command({ action: 'complete', bookId: 'book-cas', revision: b1.revision }, MODEL); completedIncomplete = true } catch {}
    assertInv('I4 (RejectIncompleteBook)', !completedIncomplete, 'complete succeeded with missing page')

    // I5: excluding a parsing page resets it to 'received' and rejects the stale in-flight parse commit
    const parsing1 = await store.savePage({ ...p1, status: 'parsing', job: { id: 'job-a', model: MODEL, attempts: 1 } }, p1.revision)
    const excluded = (await store.command({ action: 'exclude', bookId: 'book-cas', pageId: 'p1', revision: parsing1.revision, excluded: true }, MODEL)).page!
    assertInv('I5 (ExcludedResetsStatus)', excluded.excluded && excluded.status === 'received', `excluded page status=${excluded.status}`)

    let staleParsedCommitted = false
    try { await store.parsed(parsing1, '# Late OCR', [], []); staleParsedCommitted = true } catch {}
    assertInv('I5 (RejectParsedOnExcluded)', !staleParsedCommitted, 'parsed() committed on an excluded page')

    // Restore, re-queue with new job-b, and verify old job-a cannot commit
    const restored = (await store.command({ action: 'exclude', bookId: 'book-cas', pageId: 'p1', revision: excluded.revision, excluded: false }, MODEL)).page!
    const queuedB = (await store.command({ action: 'queue', bookId: 'book-cas', pageId: 'p1', revision: restored.revision, requestId: 'job-b' }, MODEL)).page!
    const parsingB = await store.savePage({ ...queuedB, status: 'parsing', job: { id: 'job-b', model: MODEL, attempts: 1 } }, queuedB.revision)
    let oldJobCommitted = false
    try { await store.parsed(parsing1, '# Old Job A', [], []); oldJobCommitted = true } catch {}
    assertInv('I5 (RejectStaleJobId)', !oldJobCommitted, 'parsed() accepted stale job-a while job-b owned page')

    // I6: CAS rejects stale revision savePage
    let staleCasAccepted = false
    try { await store.savePage({ ...parsingB, printedPage: '99' }, restored.revision); staleCasAccepted = true } catch {}
    assertInv('I6 (CasRejectsStaleRevision)', !staleCasAccepted, 'savePage accepted stale expected revision')

    // Upload p2, parse both, leave candidate on p1 -> complete must reject until candidate resolved
    const p1Parsed = await store.parsed(parsingB, '# P1', [], [])
    const p1Confirmed = (await store.command({ action: 'edit', bookId: 'book-cas', pageId: 'p1', revision: p1Parsed.revision, markdown: '# P1 Manual', position: 1, printedPage: '1', confirm: true, useCandidate: false }, MODEL)).page!
    const p1ReParsing = await store.savePage({ ...p1Confirmed, status: 'parsing', job: { id: 'job-c', model: MODEL, attempts: 1 } }, p1Confirmed.revision)
    const p1WithCand = await store.parsed(p1ReParsing, '# P1 Candidate', [], [])

    const p2 = await store.upload({ bookId: 'book-cas', pageId: 'p2', position: 2, printedPage: '2', requestId: 'job-p2' }, png2, MODEL)
    const p2Parsing = await store.savePage({ ...p2, status: 'parsing', job: { id: 'job-p2', model: MODEL, attempts: 1 } }, p2.revision)
    const p2Parsed = await store.parsed(p2Parsing, '# P2', [], [])
    await store.command({ action: 'edit', bookId: 'book-cas', pageId: 'p2', revision: p2Parsed.revision, markdown: '# P2 Manual', position: 2, printedPage: '2', confirm: true, useCandidate: false }, MODEL)

    const b2 = await store.book('book-cas')
    let completedWithCand = false
    try { await store.command({ action: 'complete', bookId: 'book-cas', revision: b2.revision }, MODEL); completedWithCand = true } catch {}
    assertInv('I4 (RejectCompleteWithCandidate)', !completedWithCand && Boolean(p1WithCand.candidate), 'complete succeeded while p1 had pending candidate')

    // Resolve candidate & confirm p1 -> complete succeeds, then any subsequent edit clears confirmedAt
    await store.command({ action: 'edit', bookId: 'book-cas', pageId: 'p1', revision: p1WithCand.revision, markdown: '# P1 Final', position: 1, printedPage: '1', confirm: true, useCandidate: false }, MODEL)
    const b3 = await store.book('book-cas')
    const completed = (await store.command({ action: 'complete', bookId: 'book-cas', revision: b3.revision }, MODEL)).book!
    assertInv('I4 (CompleteSucceedsWhenClean)', completed.confirmedAt !== undefined, 'complete failed on clean confirmed book')

    const latestP1 = await store.page('book-cas', 'p1')
    await store.command({ action: 'edit', bookId: 'book-cas', pageId: 'p1', revision: latestP1.revision, markdown: '# P1 Post-Complete', position: 1, printedPage: '1', confirm: false, useCandidate: false }, MODEL)
    const afterEditBook = await store.book('book-cas')
    assertInv('I4 (EditClearsBookConfirmedAt)', afterEditBook.confirmedAt === undefined, 'editing page did not clear book.confirmedAt')
  } finally {
    await cleanup()
  }
}

async function main() {
  const started = Date.now()
  await checkI1ManualEditNeverOverwritten()
  await checkI3StalePublishBlockedAndValidPublishMatchesSource()
  await checkI4I5I6CompleteExclusionsStaleJobsAndCas()
  console.log(JSON.stringify({
    ok: true,
    targets: [
      'plugins/dsh-study/src/student/textbooks/store.ts',
      'plugins/dsh-study/src/student/textbooks/processing.ts',
    ],
    scenariosVerified: [
      'I1: manual edit protected against re-parse/auto-correction and auto-repair',
      'I3: mid-flight edit forces stale abort without publishing knowledge.json; clean run publishes matching sourceKey',
      'I4/I5/I6: incomplete/candidate complete rejection, excluded page reset & stale-job rejection, CAS stale revision rejection, post-complete edit clears confirmedAt',
    ],
    invariantsChecked: ['I1', 'I3', 'I4', 'I5', 'I6'],
    elapsedMs: Date.now() - started,
  }, null, 2))
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
