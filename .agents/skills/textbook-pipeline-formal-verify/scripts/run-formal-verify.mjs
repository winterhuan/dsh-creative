#!/usr/bin/env node

import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const SKILL_DIR = resolve(SCRIPT_DIR, '..')
const REPO_ROOT = resolve(SKILL_DIR, '../../..')
const SPEC_PATH = resolve(SKILL_DIR, 'spec/TextbookPipelineProtocol.tla')
const CFG_MAIN = resolve(SKILL_DIR, 'spec/TextbookPipelineProtocol.cfg')
const CFG_CONC = resolve(SKILL_DIR, 'spec/TextbookPipelineConcurrency.cfg')
const REAL_CODE_SCRIPT = resolve(SKILL_DIR, 'scripts/check-real-code.ts')

const TLA_VERSION = 'v1.8.0'
const TLA_URL = `https://github.com/tlaplus/tlaplus/releases/download/${TLA_VERSION}/tla2tools.jar`
const TLA_SHA256 = 'b6cd3c359d6b9f5ee8af6699fb8e0e87606cbbff644954fbe79fd8f4b68da6f7'
const DEFAULT_JAR = join(homedir(), '.cache', 'pstack-tla', 'tla2tools.jar')

const COVERED_FILES = [
  'plugins/dsh-study/src/student/textbooks/store.ts',
  'plugins/dsh-study/src/student/textbooks/processing.ts',
  'plugins/dsh-study/src/student/textbooks/service.ts',
]

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function resolveTlaJar(allowDownload) {
  const jar = process.env.TLA2TOOLS_JAR ? resolve(process.env.TLA2TOOLS_JAR) : DEFAULT_JAR
  if (!existsSync(jar)) {
    if (!allowDownload) {
      console.error(`Missing tla2tools.jar (${TLA_VERSION}) at ${jar}.`)
      console.error(`Run with --download to fetch it, or download manually:\n  mkdir -p "${dirname(jar)}" && curl -fsSL -o "${jar}" "${TLA_URL}"`)
      process.exit(2)
    }
    mkdirSync(dirname(jar), { recursive: true })
    execFileSync('curl', ['-fsSL', '-o', jar, TLA_URL], { stdio: 'inherit' })
  }
  const actual = sha256File(jar)
  if (!process.env.TLA2TOOLS_JAR && actual !== TLA_SHA256) {
    console.error(`tla2tools.jar SHA-256 mismatch at ${jar}: expected ${TLA_SHA256}, got ${actual}`)
    process.exit(2)
  }
  return jar
}

function runTlcConfig(jar, label, cfgPath) {
  const metaDir = mkdtempSync(join(tmpdir(), 'dsh-tb-tlc-'))
  try {
    console.log(`=== ${label} ===`)
    const out = execFileSync('java', [
      '-XX:+UseParallelGC',
      '-cp', jar,
      'tlc2.TLC',
      '-workers', 'auto',
      '-deadlock',
      '-cleanup',
      '-metadir', metaDir,
      '-config', cfgPath,
      SPEC_PATH,
    ], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    const summaryLines = out.split('\n').filter(line =>
      /Model checking completed|states generated|depth of the complete|Finished in|Error:|Invariant/.test(line),
    )
    console.log(summaryLines.join('\n'))
  } catch (error) {
    const stdout = error && typeof error === 'object' && 'stdout' in error ? String(error.stdout ?? '') : ''
    const stderr = error && typeof error === 'object' && 'stderr' in error ? String(error.stderr ?? '') : ''
    console.error(stdout)
    console.error(stderr)
    console.error('TLC found a violation. Use the /statechart skill to read the shortest counterexample path in plain words.')
    process.exit(1)
  } finally {
    rmSync(metaDir, { recursive: true, force: true })
  }
}

function runRealCode() {
  console.log('\n=== [3/3] Real-Code TextbookStore & processTextbook Verifier ===')
  execFileSync('pnpm', ['exec', 'tsx', REAL_CODE_SCRIPT], {
    cwd: REPO_ROOT,
    stdio: 'inherit',
  })
}

function printFingerprints() {
  console.log('\n=== Covered Source Fingerprints (SHA-256) ===')
  for (const rel of COVERED_FILES) {
    const abs = resolve(REPO_ROOT, rel)
    console.log(`  ${rel}: ${sha256File(abs)}`)
  }
}

function main() {
  const args = new Set(process.argv.slice(2))
  const onlyTlc = args.has('--tlc-only')
  const onlyCode = args.has('--code-only')
  const allowDownload = args.has('--download')

  if (!onlyCode) {
    const jar = resolveTlaJar(allowDownload)
    runTlcConfig(jar, '[1/3] TLA+ / TLC Full Pipeline Model (2 pages, full review/repair/publish)', CFG_MAIN)
    runTlcConfig(jar, '[2/3] TLA+ / TLC Concurrency Cap Model (4 pages, 3-worker cap)', CFG_CONC)
    console.log('Tip: read TLC results or draw the state graph with the /statechart skill.')
  }
  if (!onlyTlc) {
    runRealCode()
  }
  printFingerprints()
}

main()
