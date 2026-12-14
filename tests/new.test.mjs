import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempDisposableSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'

import { parseFrontmatter } from 'astro/markdown'

await test('creating a draft never overwrites an existing entry', () => {
  using sandbox = mkdtempDisposableSync(join(tmpdir(), 'writing-'))
  const cwd = sandbox.path
  const run = (slug) =>
    spawnSync(process.execPath, [resolve('scripts/new.mjs'), 'note', slug], { cwd })
  assert.equal(run('article-1').status, 0)
  const path = join(cwd, 'src/content/writing/article-1/index.md')
  const original = readFileSync(path, 'utf8')
  assert.equal(parseFrontmatter(original).frontmatter.draft, true)
  assert.equal(run('article-1').status, 1)
  assert.equal(run('../outside').status, 1)
  assert.equal(readFileSync(path, 'utf8'), original)
})

await test('creating a book requires a valid completion date', () => {
  using sandbox = mkdtempDisposableSync(join(tmpdir(), 'book-'))
  const cwd = sandbox.path
  const run = (...args) =>
    spawnSync(process.execPath, [resolve('scripts/new.mjs'), 'book', 'example', ...args], { cwd })
  const file = join(cwd, 'src/content/books/example/index.md')
  assert.equal(run().status, 1)
  assert.equal(run('--finished', '2025-02-29').status, 1)
  assert(!existsSync(file))
  assert.equal(run('Example book', '--finished', '2024-02-29').status, 0)
  const { frontmatter } = parseFrontmatter(readFileSync(file, 'utf8'))
  assert.equal(frontmatter.title, 'Example book')
  assert.equal(frontmatter.finished.toISOString().slice(0, 10), '2024-02-29')
})
