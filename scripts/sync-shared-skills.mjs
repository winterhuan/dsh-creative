import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { cp, lstat, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const sourcePath = 'tools/shared-agent-skills'
const sourceRoot = path.resolve(projectRoot, sourcePath)
const sourceSkillsRoot = path.join(sourceRoot, '.agents', 'skills')
const targetSkillsRoot = path.join(projectRoot, '.agents', 'skills')
const lockPath = path.join(projectRoot, '.agents', 'shared-skills.lock.json')
const skillNamePattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function git(args) {
  return execFileSync('git', args, { cwd: projectRoot, encoding: 'utf8' }).trim()
}

function assertSkillName(name, source) {
  if (typeof name !== 'string' || !skillNamePattern.test(name)) {
    throw new Error(`${source} contains an invalid skill name: ${String(name)}`)
  }
}

function skillPath(root, name) {
  assertSkillName(name, 'skill list')
  const target = path.resolve(root, name)
  if (path.dirname(target) !== path.resolve(root)) throw new Error(`skill path escapes its root: ${name}`)
  return target
}

function readSubmodulePin() {
  const entry = git(['ls-files', '--stage', '--', sourcePath])
    .split(/\r?\n/)
    .find(line => line.endsWith(`\t${sourcePath}`))
  const commit = entry?.match(/^160000 ([0-9a-f]{40}) 0\t/)?.[1]
  if (!commit) throw new Error(`${sourcePath} is not initialized and pinned in the parent index`)

  const checkout = git(['-C', sourceRoot, 'rev-parse', 'HEAD'])
  if (checkout !== commit) {
    throw new Error(`shared skills checkout ${checkout} differs from parent pin ${commit}; run git submodule update --init ${sourcePath}`)
  }
  const changes = git(['-C', sourceRoot, 'status', '--porcelain', '--untracked-files=all'])
  if (changes) throw new Error(`${sourcePath} has local changes; sync only from a clean pinned commit`)
  return commit
}

async function listFiles(root) {
  const files = []
  async function visit(directory, prefix = '') {
    const entries = await readdir(directory, { withFileTypes: true })
    entries.sort((left, right) => left.name < right.name ? -1 : left.name > right.name ? 1 : 0)
    for (const entry of entries) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name
      const target = path.join(directory, entry.name)
      if (entry.isDirectory()) await visit(target, relative)
      else if (entry.isFile()) files.push(relative)
      else throw new Error(`unsupported file type in skill package: ${target}`)
    }
  }
  await visit(root)
  return files
}

async function treeHash(root) {
  const hash = createHash('sha256')
  for (const relative of await listFiles(root)) {
    hash.update(relative).update('\0').update(await readFile(path.join(root, relative))).update('\0')
  }
  return hash.digest('hex')
}

async function pathKind(target) {
  try {
    const info = await lstat(target)
    return info.isDirectory() ? 'directory' : 'other'
  }
  catch (error) {
    if (error?.code === 'ENOENT') return 'missing'
    throw error
  }
}

async function readLock() {
  if (!existsSync(lockPath)) return undefined
  const lock = JSON.parse(await readFile(lockPath, 'utf8'))
  if (lock?.schemaVersion !== 1 || lock.sourcePath !== sourcePath || !/^[0-9a-f]{40}$/.test(lock.commit)) {
    throw new Error(`${lockPath} has an unsupported schema or source pin`)
  }
  if (!lock.skills || typeof lock.skills !== 'object' || Array.isArray(lock.skills)) {
    throw new Error(`${lockPath} must map shared skill names to content hashes`)
  }
  for (const [name, hash] of Object.entries(lock.skills)) {
    assertSkillName(name, lockPath)
    if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash)) {
      throw new Error(`${lockPath} has an invalid hash for ${name}`)
    }
  }
  return lock
}

async function main() {
  const args = process.argv.slice(2)
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
    throw new Error('usage: node scripts/sync-shared-skills.mjs [--check]')
  }
  const checkOnly = args[0] === '--check'
  const commit = readSubmodulePin()
  const manifest = JSON.parse(await readFile(path.join(sourceRoot, 'skills-manifest.json'), 'utf8'))
  if (!Array.isArray(manifest.sharedSkills)) throw new Error('shared skills manifest has no sharedSkills array')
  const names = [...manifest.sharedSkills].sort()
  if (new Set(names).size !== names.length) throw new Error('shared skills manifest contains duplicate names')

  const sourceHashes = new Map()
  for (const name of names) {
    const source = skillPath(sourceSkillsRoot, name)
    if (!existsSync(path.join(source, 'SKILL.md'))) throw new Error(`shared skill is missing SKILL.md: ${name}`)
    sourceHashes.set(name, await treeHash(source))
  }

  const previous = await readLock()
  const previousHashes = previous?.skills ?? {}
  if (checkOnly) {
    if (!previous) throw new Error('shared skills are not synced; run pnpm run skills:sync')
    const previousNames = Object.keys(previousHashes).sort()
    if (previous.commit !== commit || previousNames.join('\n') !== names.join('\n')) {
      throw new Error('shared skills lock is stale; run pnpm run skills:sync')
    }
    for (const name of names) {
      const sourceHash = sourceHashes.get(name)
      if (previousHashes[name] !== sourceHash) throw new Error(`shared skills lock hash is stale: ${name}`)
      const target = skillPath(targetSkillsRoot, name)
      if (await pathKind(target) !== 'directory' || await treeHash(target) !== sourceHash) {
        throw new Error(`shared skill copy differs from its pinned source: ${name}`)
      }
    }
    process.stdout.write(`Verified ${names.length} shared skills at ${commit.slice(0, 12)}.\n`)
    return
  }

  for (const name of names) {
    const target = skillPath(targetSkillsRoot, name)
    if (await pathKind(target) !== 'directory') continue
    const actualHash = await treeHash(target)
    const previousHash = previousHashes[name]
    if (previousHash === undefined && actualHash !== sourceHashes.get(name)) {
      throw new Error(`refusing to overwrite project-owned skill: ${name}`)
    }
    if (previousHash !== undefined && actualHash !== previousHash && actualHash !== sourceHashes.get(name)) {
      throw new Error(`synced skill has local edits; preserve or resolve them before syncing: ${name}`)
    }
  }

  for (const [name, previousHash] of Object.entries(previousHashes)) {
    if (sourceHashes.has(name)) continue
    const target = skillPath(targetSkillsRoot, name)
    const kind = await pathKind(target)
    if (kind === 'other') throw new Error(`refusing to remove a non-directory skill path: ${name}`)
    if (kind === 'directory' && await treeHash(target) !== previousHash) {
      throw new Error(`removed shared skill has local edits; preserve or resolve them before syncing: ${name}`)
    }
  }

  for (const [name, previousHash] of Object.entries(previousHashes)) {
    if (sourceHashes.has(name)) continue
    await rm(skillPath(targetSkillsRoot, name), { recursive: true, force: true })
  }

  for (const name of names) {
    const source = skillPath(sourceSkillsRoot, name)
    const target = skillPath(targetSkillsRoot, name)
    const kind = await pathKind(target)
    if (kind === 'directory' && await treeHash(target) === sourceHashes.get(name)) continue
    if (kind === 'directory') await rm(target, { recursive: true, force: true })
    await cp(source, target, { recursive: true, errorOnExist: true, force: false })
  }

  const lock = {
    schemaVersion: 1,
    sourcePath,
    commit,
    skills: Object.fromEntries(names.map(name => [name, sourceHashes.get(name)])),
  }
  await writeFile(lockPath, `${JSON.stringify(lock, null, 2)}\n`, 'utf8')
  process.stdout.write(`Synced ${names.length} shared skills from ${commit.slice(0, 12)}.\n`)
}

main().catch((error) => {
  process.stderr.write(`sync-shared-skills: ${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
})
