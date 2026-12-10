import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { scanRepositoryReferences } from '../scripts/verify-repository-references.ts'

const organization = ['deepseek', 'harness'].join('-')
const forbidden = 'https://github.com/' + organization + '/example'

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'dsh-reference-scan-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  const plugin = join(root, 'plugins/example')
  mkdirSync(plugin, { recursive: true })
  for (const cwd of [root, plugin]) execFileSync('git', ['init', '--quiet'], { cwd })
  writeFileSync(join(root, '.gitmodules'), '[submodule "plugins/example"]\npath = plugins/example\n')
  writeFileSync(join(plugin, 'package.json'), '{}\n')
  writeFileSync(join(root, '.gitignore'), readFileSync(new URL('../.gitignore', import.meta.url)))
  return { root, plugin }
}

it('ignores local output while checking new source and explicitly tracked output', () => {
  const { root, plugin } = fixture()
  mkdirSync(join(root, 'output'))
  writeFileSync(join(root, 'output/local.txt'), forbidden)
  writeFileSync(join(root, 'output/tracked.txt'), forbidden)
  execFileSync('git', ['add', '-f', 'output/tracked.txt'], { cwd: root })
  writeFileSync(join(root, 'new.md'), forbidden)
  writeFileSync(join(plugin, 'new.ts'), forbidden)
  const findings = scanRepositoryReferences(root)
  expect(findings).toEqual(expect.arrayContaining([
    { file: 'new.md', line: 1, kind: 'organization-url' },
    { file: 'plugins/example/new.ts', line: 1, kind: 'organization-url' },
    { file: 'output/tracked.txt', line: 1, kind: 'organization-url' },
  ]))
  expect(findings).toHaveLength(3)
})

it('preserves commit matching, line numbers, exclusions and blob handling', () => {
  const { root, plugin } = fixture()
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '--allow-empty', '-qm', 'Fixture'], { cwd: root })
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim()
  const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: root, input: 'fixture', encoding: 'utf8' }).trim()
  writeFileSync(join(root, 'guide.md'), ['Intro', commit.toUpperCase() + ' ' + commit, blob, forbidden + ' ' + commit.slice(0, 12)].join('\n'))
  writeFileSync(join(plugin, 'new.md'), commit)
  for (const directory of ['vendor', '.agents/notes/archived']) {
    mkdirSync(join(root, directory), { recursive: true })
    writeFileSync(join(root, directory, 'ignored.md'), forbidden + ' ' + commit)
  }
  expect(scanRepositoryReferences(root)).toEqual([
    { file: 'guide.md', line: 2, kind: 'commit-hash' },
    { file: 'guide.md', line: 4, kind: 'organization-url' },
    { file: 'guide.md', line: 4, kind: 'commit-hash' },
    { file: 'plugins/example/new.md', line: 1, kind: 'commit-hash' },
  ])
})

it('scans a text corpus larger than the child heap without retaining every source', () => {
  const { root } = fixture()
  mkdirSync(join(root, 'docs'))
  // The corpus exceeds the heap; each individual file fits comfortably within it.
  const source = 'a'.repeat(40) + '\n' + 'ordinary source text without a repository reference\n'.repeat(40000)
  for (let i = 0; i < 64; i++) writeFileSync(join(root, 'docs', i + '.md'), source)
  writeFileSync(join(root, 'docs/violation.md'), forbidden)
  const scanner = new URL('../scripts/verify-repository-references.ts', import.meta.url).href
  const result = spawnSync(process.execPath, ['--max-old-space-size=64', '--input-type=module', '-e',
    'import { scanRepositoryReferences } from ' + JSON.stringify(scanner) + '; console.log(JSON.stringify(scanRepositoryReferences(process.argv[1])))', root],
  { cwd: root, encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024 })
  expect(result.error).toBeUndefined()
  expect(result.signal, result.stderr).toBeNull()
  expect(result.status, result.stderr).toBe(0)
  expect(JSON.parse(result.stdout)).toEqual([{ file: 'docs/violation.md', line: 1, kind: 'organization-url' }])
}, 40000)
