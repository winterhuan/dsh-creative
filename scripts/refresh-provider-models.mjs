#!/usr/bin/env node
import { DatabaseSync, backup } from 'node:sqlite'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { homedir } from 'node:os'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'

const home = homedir()
const ccSwitchDb = join(home, '.cc-switch', 'cc-switch.db')
const paseoConfigPath = join(home, '.paseo', 'config.json')
const dryRun = !process.argv.includes('--apply')
const skipName = '666'
const skipAppTypes = new Set(['gemini', 'agy'])

const paseoIdsByCcSwitchName = new Map([
  ['codex:xiaotu', 'codex-xiaotu'],
  ['codex:key ruo', 'codex-key-ruo'],
  ['codex:大肥鱼', 'codex-dafeiyu'],
  ['codex:星驰api公益站', 'codex-xingchi'],
  ['codex:轻享ai', 'codex-qingxiang'],
  ['codex:轻享ai-2458320131', 'codex-qingxiang-2458320131'],
  ['codex:chatflowsai', 'codex-chatflows'],
  ['claude:anyrouter', 'anyrouter-claude'],
])

function normalize(value) {
  return value.trim().toLocaleLowerCase()
}

function modelEndpoint(row, config) {
  const env = config.env ?? {}
  if (row.app_type === 'claude') {
    const base = env.ANTHROPIC_BASE_URL
    const key = env.ANTHROPIC_AUTH_TOKEN ?? env.ANTHROPIC_API_KEY
    if (!base || !key) return null
    return { url: appendVersionedPath(base, '/v1/models'), headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, kind: 'anthropic' }
  }
  if (row.app_type === 'gemini' || row.app_type === 'agy') {
    const base = env.GOOGLE_GEMINI_BASE_URL
    const key = env.GEMINI_API_KEY
    if (!base || !key) return null
    const url = new URL(appendVersionedPath(base, '/v1beta/models'))
    url.searchParams.set('key', key)
    return { url, headers: {}, kind: 'gemini' }
  }
  if (row.app_type === 'codex') {
    const key = config.auth?.OPENAI_API_KEY
    const base = config.config?.match(/^\s*base_url\s*=\s*"([^"]+)"/m)?.[1]
    if (!base || !key) return null
    return { url: appendVersionedPath(base, '/v1/models'), headers: { authorization: `Bearer ${key}` }, kind: 'openai' }
  }
  return null
}

function appendVersionedPath(base, path) {
  const url = new URL(base)
  const current = url.pathname.replace(/\/+$/, '')
  const version = path.match(/^\/v\d+(?:beta)?/i)?.[0]
  if (!current || current === '/') url.pathname = path
  else if (version && current.endsWith(version)) url.pathname = `${current}${path.slice(version.length)}`
  else if (current.endsWith(path)) url.pathname = current
  else url.pathname = `${current}${path}`
  return url
}

function parseModels(body, kind) {
  const list = kind === 'gemini' ? body.models : body.data ?? body.models
  if (!Array.isArray(list)) throw new Error('response has no models array')
  const models = list.flatMap((item) => {
    const id = kind === 'gemini' ? item.name?.replace(/^models\//, '') : item.id ?? item.model
    if (typeof id !== 'string' || !id) return []
    return [{ ...item, model: id, displayName: kind === 'gemini' ? item.displayName ?? id : item.displayName ?? item.name ?? id }]
  })
  if (models.length === 0) throw new Error('response contains no usable model IDs')
  return models
}

function paseoModels(models, existing = []) {
  const prior = new Map(existing.map((model) => [model.id, model]))
  return models.map(({ model, displayName, ...metadata }) => {
    const old = prior.get(model) ?? {}
    return { ...old, ...metadata, id: model, label: old.label ?? displayName, isDefault: old.isDefault ?? false }
  })
}

async function fetchCatalog(endpoint) {
  const response = await fetch(endpoint.url, {
    headers: { accept: 'application/json', ...endpoint.headers },
    signal: AbortSignal.timeout(20_000),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return parseModels(await response.json(), endpoint.kind)
}

async function main() {
  if (!existsSync(ccSwitchDb) || !existsSync(paseoConfigPath)) {
    throw new Error('CC Switch database or Paseo config was not found')
  }
  const db = new DatabaseSync(ccSwitchDb)
  const rows = db.prepare('SELECT id, app_type, name, settings_config FROM providers ORDER BY app_type, sort_index, name').all()
  const paseoConfig = JSON.parse(await readFile(paseoConfigPath, 'utf8'))
  const results = []
  const updates = []
  const pending = rows.slice()
  const workers = Array.from({ length: 4 }, async () => {
    while (pending.length > 0) {
      const row = pending.shift()
      if (!row) return
      if (skipAppTypes.has(row.app_type)) {
        results.push({ app: row.app_type, name: row.name, status: 'skipped (requested)' })
        continue
      }
      if (normalize(row.name) === skipName) {
        results.push({ app: row.app_type, name: row.name, status: 'skipped (requested)' })
        continue
      }
      try {
        const config = JSON.parse(row.settings_config)
        const endpoint = modelEndpoint(row, config)
        if (!endpoint) {
          results.push({ app: row.app_type, name: row.name, status: 'skipped (no supported model endpoint)' })
          continue
        }
        const models = await fetchCatalog(endpoint)
        const oldCatalog = config.modelCatalog ?? {}
        const oldModels = new Map((oldCatalog.models ?? []).map((model) => [model.model, model]))
        const mergedModels = models.map((model) => ({ ...oldModels.get(model.model), ...model }))
        config.modelCatalog = { ...oldCatalog, models: mergedModels }
        const paseoId = paseoIdsByCcSwitchName.get(`${row.app_type}:${normalize(row.name)}`)
        const paseoProvider = paseoId ? paseoConfig.agents?.providers?.[paseoId] : null
        if (paseoProvider) paseoProvider.models = paseoModels(models, paseoProvider.models)
        updates.push({ id: row.id, app_type: row.app_type, settings_config: JSON.stringify(config) })
        results.push({ app: row.app_type, name: row.name, status: paseoProvider ? 'refreshed CC Switch + Paseo' : 'refreshed CC Switch', count: models.length, paseo: paseoProvider ? paseoId : undefined })
      } catch (error) {
        results.push({ app: row.app_type, name: row.name, status: `failed: ${error.message}` })
      }
    }
  })
  await Promise.all(workers)

  if (!dryRun && updates.length > 0) {
    const stamp = new Date().toISOString().replaceAll(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
    const backupDir = join(home, '.cc-switch', 'backups', `refresh-provider-models-${stamp}`)
    await mkdir(backupDir, { recursive: true, mode: 0o700 })
    await backup(db, join(backupDir, 'cc-switch.db'))
    await writeFile(join(backupDir, 'paseo-config.json'), await readFile(paseoConfigPath), { mode: 0o600 })

    db.exec('BEGIN IMMEDIATE')
    try {
      const update = db.prepare('UPDATE providers SET settings_config = ? WHERE id = ? AND app_type = ?')
      for (const item of updates) update.run(item.settings_config, item.id, item.app_type)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }

    const tempPath = join(dirname(paseoConfigPath), `.config.${process.pid}.tmp`)
    await writeFile(tempPath, `${JSON.stringify(paseoConfig, null, 2)}\n`, { mode: 0o600 })
    await rename(tempPath, paseoConfigPath)
    const reload = spawnSync('paseo', ['reload'], { encoding: 'utf8' })
    if (reload.status !== 0) results.push({ status: `warning: Paseo reload failed (${reload.stderr.trim() || reload.status})` })
    results.push({ status: `backup: ${backupDir}` })
  }

  db.close()
  console.log(JSON.stringify({ mode: dryRun ? 'dry-run' : 'applied', updated: updates.length, results }, null, 2))
  if (results.some((result) => result.status.startsWith('failed:'))) process.exitCode = 1
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
