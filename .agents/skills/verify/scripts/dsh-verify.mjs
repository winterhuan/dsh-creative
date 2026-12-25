#!/usr/bin/env node

import { execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(SCRIPT_DIR, '../../../..')

const PLUGINS = {
  'skill-viewer': {
    packageName: '@winterhuan/dsh-skill-viewer',
    installDir: 'plugins/dsh-skills-viewer/plugin',
    artifactCheck: 'plugins/dsh-skills-viewer/plugin/package.json',
    buildHint: 'pnpm --dir plugins/dsh-skills-viewer run build',
  },
  'project-default-mode': {
    packageName: '@winterhuan/dsh-project-default-mode',
    installDir: 'plugins/dsh-project-default-mode/packages/winterhuan/project-default-mode',
    artifactCheck: 'plugins/dsh-project-default-mode/packages/winterhuan/project-default-mode/lib/index.js',
    buildHint: 'pnpm --dir plugins/dsh-project-default-mode run build',
  },
  'model-options': {
    packageName: '@winterhuan/dsh-client-ui-settings-model-options',
    installDir: 'plugins/dsh-client-ui-settings-model-options/packages/winterhuan/ui-settings-model-options',
    artifactCheck: 'plugins/dsh-client-ui-settings-model-options/packages/winterhuan/ui-settings-model-options/lib/client.js',
    buildHint: 'pnpm --dir plugins/dsh-client-ui-settings-model-options run build',
  },
  study: {
    packageName: '@winterhuan/dsh-study',
    installDir: 'plugins/dsh-study',
    artifactCheck: 'plugins/dsh-study/lib/client.js',
    buildHint: 'pnpm --dir plugins/dsh-study run build',
  },
  paseo: {
    packageName: '@winterhuan/dsh-agent-loop-paseo',
    installDir: 'plugins/dsh-agent-loop-paseo',
    artifactCheck: 'plugins/dsh-agent-loop-paseo/lib/index.js',
    buildHint: 'pnpm --dir plugins/dsh-agent-loop-paseo run build',
  },
  'shadow-mind': {
    packageName: '@winterhuan/dsh-shadow-mind',
    installDir: 'plugins/dsh-shadow-mind',
    artifactCheck: 'plugins/dsh-shadow-mind/lib/client.js',
    buildHint: 'pnpm --dir plugins/dsh-shadow-mind run build',
  },
  'media-desk': {
    packageName: '@winterhuan/dsh-media-desk',
    installDir: 'plugins/dsh-media-desk',
    artifactCheck: 'plugins/dsh-media-desk/dist/client.js',
    buildHint: 'pnpm --dir plugins/dsh-media-desk run build',
  },
  'oh-story': {
    packageName: '@winterhuan/oh-story-dsh',
    installDir: 'plugins/oh-story-dsh/packages/dsh-plugin',
    artifactCheck: 'plugins/oh-story-dsh/packages/dsh-plugin/lib/index.js',
    buildHint: 'pnpm --dir plugins/oh-story-dsh run build',
  },
  superagent: {
    packageName: 'dsh-superagent',
    installDir: 'plugins/dsh-superagent-prototype',
    artifactCheck: 'plugins/dsh-superagent-prototype/lib/index.js',
    buildHint: 'pnpm --dir plugins/dsh-superagent-prototype run build',
  },
}

const DEFAULT_PLUGINS = ['skill-viewer', 'project-default-mode', 'model-options']

function usage() {
  console.error([
    'Usage:',
    '  dsh-verify.mjs launch [--plugins <csv|all>] [--paseo-home <temporary-daemon-home>] [--run-id <id>] [--run-dir <dir>] [--evidence-dir <dir>] [--timeout <ms>]',
    '  dsh-verify.mjs doctor (--run-id <id> | --run-dir <dir>)',
    '  dsh-verify.mjs cleanup (--run-id <id> | --run-dir <dir>)',
    '',
    `Available plugins: ${Object.keys(PLUGINS).join(', ')}`,
  ].join('\n'))
  process.exit(2)
}

function resolveRunDir(flags) {
  if (flags['run-dir']) return resolve(flags['run-dir'])
  if (flags['run-id']) return resolve(tmpdir(), `dsh-creative-verify-${flags['run-id']}`)
  throw new Error('Specify --run-id <id> or --run-dir <dir>')
}

function parseFlags(argv) {
  const flags = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (!arg.startsWith('--')) throw new Error(`Unexpected positional argument: ${arg}`)
    const key = arg.slice(2)
    const value = argv[i + 1]
    if (value === undefined || value.startsWith('--')) throw new Error(`Missing value for --${key}`)
    flags[key] = value
    i++
  }
  return flags
}

function sleep(ms) {
  return new Promise(resolvePromise => setTimeout(resolvePromise, ms))
}

function isInside(childPath, parentPath) {
  const rel = relative(resolve(parentPath), resolve(childPath))
  return rel === '' || (!rel.startsWith('..') && !rel.startsWith('/'))
}

function pidAlive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function processCommand(pid) {
  try {
    return execFileSync('ps', ['-p', String(pid), '-o', 'command='], { encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
}

function resolvePlugins(raw) {
  if (!raw) return [...DEFAULT_PLUGINS]
  // Replacing the agent loop and connecting to a daemon requires explicit opt-in.
  if (raw === 'all') return Object.keys(PLUGINS).filter(key => key !== 'paseo')
  const items = raw.split(',').map(item => item.trim()).filter(Boolean)
  if (items.length === 0) throw new Error('At least one plugin name is required')
  for (const name of items) {
    if (!(name in PLUGINS)) {
      throw new Error(`Unknown plugin "${name}". Available: ${Object.keys(PLUGINS).join(', ')}`)
    }
  }
  return [...new Set(items)]
}

function isolatedPaseoHome(path) {
  if (!path) throw new Error('The paseo plugin requires --paseo-home pointing to a running temporary daemon')
  const home = realpathSync(path)
  if (!isInside(home, realpathSync(tmpdir()))) throw new Error('The verification Paseo home must be under the temporary directory')
  const pidFile = resolve(home, 'paseo.pid')
  if (!isInside(realpathSync(pidFile), home)) throw new Error('Expected a local test paseo.pid')
  const pid = JSON.parse(readFileSync(pidFile, 'utf8'))
  const status = JSON.parse(execFileSync('paseo', ['daemon', 'status', '--home', home, '--json'], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  }))
  if (status.desktopManaged !== false || status.connectedDaemon !== 'reachable' || realpathSync(status.home) !== home ||
      !pid.serverId || status.serverId !== pid.serverId || status.listen !== pid.listen || !/^127[.]0[.]0[.]1:[0-9]+$/.test(pid.listen)) {
    throw new Error('Expected a running standalone Paseo test daemon on loopback')
  }
  return home
}

function writeDemoSkill(skillsRootDir) {
  const skillDir = resolve(skillsRootDir, 'verify-demo')
  const refsDir = resolve(skillDir, 'references')
  mkdirSync(refsDir, { recursive: true })

  writeFileSync(resolve(skillDir, 'SKILL.md'), [
    '---',
    'name: verify-demo',
    'description: Synthetic project skill seeded for Skill Viewer verification.',
    '---',
    '',
    '# Verify Demo Skill',
    '',
    'This synthetic skill proves that Skill Viewer discovers project-scoped skills and reads local references.',
    '',
    'See [sample reference](references/sample.md) for the seeded reference file.',
    '',
  ].join('\n'))

  writeFileSync(resolve(refsDir, 'sample.md'), [
    '# Sample Reference',
    '',
    'VERIFICATION_SENTINEL: dsh-creative-skill-viewer-ref-ok',
    '',
  ].join('\n'))
}

function seedWorkspace(documentsDir) {
  const projectDir = resolve(documentsDir, 'verify-project')
  mkdirSync(projectDir, { recursive: true })

  writeFileSync(resolve(projectDir, 'README.md'), [
    '# Verify Project',
    '',
    'Synthetic workspace seeded by dsh-verify.mjs for isolated DSH verification.',
    '',
  ].join('\n'))

  writeDemoSkill(resolve(projectDir, '.agents/skills'))

  return projectDir
}

async function fetchHttpStatus(url) {
  try {
    const response = await fetch(url, { redirect: 'manual' })
    const contentType = response.headers.get('content-type') ?? ''
    const body = await response.text()
    const isHtml = contentType.includes('text/html') || /<!doctype|<html/i.test(body)
    return {
      ready: (response.status === 401 || response.status === 200) && isHtml,
      authGateActive: response.status === 401,
      status: response.status,
      isHtml,
    }
  } catch (error) {
    return { ready: false, authGateActive: false, status: 0, isHtml: false, error: error instanceof Error ? error.message : String(error) }
  }
}

async function cmdLaunch(flags) {
  const plugins = resolvePlugins(flags.plugins)
  const paseoHome = plugins.includes('paseo') ? isolatedPaseoHome(flags['paseo-home']) : undefined
  const runId = flags['run-id'] ?? `${new Date().toISOString().replace(/[:.]/g, '-')}-${randomBytes(3).toString('hex')}`
  const runDir = resolve(flags['run-dir'] ?? resolve(tmpdir(), `dsh-creative-verify-${runId}`))
  const evidenceDir = resolve(flags['evidence-dir'] ?? resolve(REPO_ROOT, 'output/verify', runId))
  const timeoutMs = Number(flags.timeout ?? 30000)

  if (!Number.isFinite(timeoutMs) || timeoutMs < 1000) {
    throw new Error(`Invalid --timeout value: ${flags.timeout}`)
  }
  if (isInside(evidenceDir, runDir)) {
    throw new Error(`evidenceDir (${evidenceDir}) must not live inside runDir (${runDir}) so cleanup preserves proof`)
  }

  for (const key of plugins) {
    const meta = PLUGINS[key]
    const artifact = resolve(REPO_ROOT, meta.artifactCheck)
    if (!existsSync(artifact)) {
      throw new Error(`Missing built artifact for "${key}" at ${artifact}. Build it first: ${meta.buildHint}`)
    }
  }

  const dshHome = resolve(runDir, 'dsh-home')
  const documentsDir = resolve(runDir, 'documents')
  const wikiDir = resolve(runDir, 'wiki')
  const patchPath = resolve(runDir, 'override.patch.yml')
  const logPath = resolve(runDir, 'dsh.log')
  const loginUrlFile = resolve(runDir, 'login-url.txt')
  const statePath = resolve(runDir, 'state.json')

  mkdirSync(dshHome, { recursive: true })
  mkdirSync(documentsDir, { recursive: true })
  mkdirSync(wikiDir, { recursive: true })
  mkdirSync(evidenceDir, { recursive: true })

  const seedWorkspaceDir = seedWorkspace(documentsDir)
  const env = { ...process.env, DSH_HOME: dshHome, WIKI_PATH: wikiDir }

  execFileSync('dsh', ['--profile', 'verify', '--from-default-profile', 'web', '--dump-config'], {
    env,
    stdio: ['ignore', 'ignore', 'pipe'],
  })

  for (const key of plugins) {
    const installPath = resolve(REPO_ROOT, PLUGINS[key].installDir)
    execFileSync('dsh', ['plugin', '--profile', 'verify', 'add', installPath], {
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  }

  const patchLines = [
    '- id: workspace-controller',
    '  config:',
    `    documentsDirectory: ${JSON.stringify(documentsDir)}`,
  ]
  if (paseoHome) {
    patchLines.push('- id: agent-loop-paseo', '  config:', '    paseoHome: ' + JSON.stringify(paseoHome))
  }
  if (flags['default-preset']) {
    patchLines.push(
      '- id: agent-preset-registry',
      '  config:',
      `    default: ${JSON.stringify(flags['default-preset'])}`,
    )
  }
  patchLines.push('')
  writeFileSync(patchPath, patchLines.join('\n'))

  const logFd = openSync(logPath, 'w')
  const child = spawn('dsh', [
    '--profile', 'verify',
    '--patch', patchPath,
    '--host', '127.0.0.1',
    '--port', '0',
    '--no-open',
  ], {
    env,
    detached: true,
    stdio: ['ignore', logFd, logFd],
  })
  child.unref()

  const deadline = Date.now() + timeoutMs
  let loginUrl = null
  let baseUrl = null
  let port = null

  while (Date.now() < deadline) {
    if (!pidAlive(child.pid)) {
      const logContent = existsSync(logPath) ? readFileSync(logPath, 'utf8') : ''
      throw new Error(`dsh exited prematurely (pid ${child.pid}). Log:\n${logContent}`)
    }
    const logContent = existsSync(logPath) ? readFileSync(logPath, 'utf8') : ''
    const match = logContent.match(/dsh web:\s+(http:\/\/127\.0\.0\.1:(\d+)\/\?token=\S+)/)
    if (match) {
      loginUrl = match[1]
      port = Number(match[2])
      baseUrl = `http://127.0.0.1:${port}/`
      const probe = await fetchHttpStatus(baseUrl)
      if (probe.ready) break
    }
    await sleep(200)
  }

  if (!loginUrl || !baseUrl || !port) {
    try { process.kill(child.pid, 'SIGTERM') } catch {}
    const logContent = existsSync(logPath) ? readFileSync(logPath, 'utf8') : ''
    const redacted = logContent.replace(/token=\S+/g, 'token=<REDACTED>')
    throw new Error(`Timed out waiting for DSH readiness after ${timeoutMs}ms. Log:\n${redacted}`)
  }

  writeFileSync(loginUrlFile, `${loginUrl}\n`, { mode: 0o600 })
  chmodSync(loginUrlFile, 0o600)

  const state = {
    runId,
    runDir,
    evidenceDir,
    dshHome,
    paseoHome,
    documentsDir,
    wikiDir,
    seedWorkspaceDir,
    patchPath,
    logPath,
    loginUrlFile,
    profile: 'verify',
    pid: child.pid,
    port,
    baseUrl,
    plugins: plugins.map(key => ({ key, packageName: PLUGINS[key].packageName, installDir: PLUGINS[key].installDir })),
    startedAt: new Date().toISOString(),
  }
  writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`)
  console.log(JSON.stringify(state, null, 2))
}

async function cmdDoctor(flags) {
  const runDir = resolveRunDir(flags)
  const statePath = resolve(runDir, 'state.json')
  if (!existsSync(statePath)) {
    console.log(JSON.stringify({ ok: false, reason: `state.json not found at ${statePath}` }, null, 2))
    process.exit(1)
  }

  const state = JSON.parse(readFileSync(statePath, 'utf8'))
  const dailyHome = resolve(homedir(), '.dsh')
  const isolatedHome = resolve(state.dshHome) !== dailyHome
  const alive = pidAlive(state.pid)
  const cmd = alive ? processCommand(state.pid) : ''
  const ownsProcess = alive && /dsh|node/i.test(cmd)
  const http = await fetchHttpStatus(state.baseUrl)
  const loginUrlPresent = existsSync(state.loginUrlFile) && readFileSync(state.loginUrlFile, 'utf8').trim().length > 0
  const evidenceIsolated = existsSync(state.evidenceDir) && !isInside(state.evidenceDir, runDir)

  let configOk = false
  let missingPlugins = []
  let documentsDirConfigured = false
  try {
    const dumped = execFileSync('dsh', ['--profile', state.profile, '--patch', state.patchPath, '--dump-config'], {
      env: { ...process.env, DSH_HOME: state.dshHome },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    missingPlugins = state.plugins
      .map(p => p.packageName)
      .filter(pkg => !dumped.includes(pkg))
    documentsDirConfigured = dumped.includes(state.documentsDir)
    const paseoOk = !state.plugins.some(p => p.key === 'paseo') || dumped.includes(isolatedPaseoHome(state.paseoHome))
    configOk = missingPlugins.length === 0 && documentsDirConfigured && paseoOk
  } catch {
    configOk = false
  }

  const checks = {
    isolatedHome,
    ownsProcess,
    httpReady: http.ready,
    authGateActive: http.authGateActive,
    httpStatus: http.status,
    configOk,
    documentsDirConfigured,
    missingPlugins,
    loginUrlPresent,
    evidenceIsolated,
  }
  const ok = isolatedHome && ownsProcess && checks.httpReady && configOk && loginUrlPresent && evidenceIsolated

  console.log(JSON.stringify({
    ok,
    runId: state.runId,
    pid: state.pid,
    baseUrl: state.baseUrl,
    evidenceDir: state.evidenceDir,
    plugins: state.plugins.map(p => p.key),
    checks,
  }, null, 2))
  process.exit(ok ? 0 : 1)
}

function countFilesRecursive(dir) {
  if (!existsSync(dir)) return 0
  let total = 0
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) total += countFilesRecursive(full)
    else total += 1
  }
  return total
}

async function cmdCleanup(flags) {
  const runDir = resolveRunDir(flags)
  const statePath = resolve(runDir, 'state.json')
  let state = null
  if (existsSync(statePath)) {
    state = JSON.parse(readFileSync(statePath, 'utf8'))
  }

  let stoppedPid = null
  let stopSignal = null
  if (state && typeof state.pid === 'number' && pidAlive(state.pid)) {
    const cmd = processCommand(state.pid)
    if (/dsh|node/i.test(cmd)) {
      stoppedPid = state.pid
      stopSignal = 'SIGTERM'
      try { process.kill(state.pid, 'SIGTERM') } catch {}
      const deadline = Date.now() + 5000
      while (Date.now() < deadline && pidAlive(state.pid)) {
        await sleep(150)
      }
      if (pidAlive(state.pid)) {
        stopSignal = 'SIGKILL'
        try { process.kill(state.pid, 'SIGKILL') } catch {}
      }
    }
  }

  const evidenceDir = state?.evidenceDir ? resolve(state.evidenceDir) : null
  if (evidenceDir && isInside(evidenceDir, runDir)) {
    throw new Error(`Refusing to remove runDir (${runDir}) because evidenceDir (${evidenceDir}) is inside it`)
  }

  rmSync(runDir, { recursive: true, force: true })

  const evidenceExists = evidenceDir ? existsSync(evidenceDir) : null
  const evidenceFileCount = evidenceDir && evidenceExists ? countFilesRecursive(evidenceDir) : 0

  console.log(JSON.stringify({
    cleaned: !existsSync(runDir),
    runDir,
    stoppedPid,
    stopSignal,
    evidenceDir,
    evidenceExists,
    evidenceFileCount,
  }, null, 2))
}

async function main() {
  const [command, ...rest] = process.argv.slice(2)
  if (!command || command === '-h' || command === '--help') usage()
  const flags = parseFlags(rest)
  if (command === 'launch') await cmdLaunch(flags)
  else if (command === 'doctor') await cmdDoctor(flags)
  else if (command === 'cleanup') await cmdCleanup(flags)
  else usage()
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
