import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, globSync, mkdtempDisposableSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { test } from 'node:test'

import { parseFrontmatter } from 'astro/markdown'

import { printV1 } from '../src/lib/print.ts'

function entries(collection) {
  return globSync('src/content/' + collection + '/*/index.md').map((file) => ({
    id: basename(dirname(file)),
    ...parseFrontmatter(readFileSync(file, 'utf8')).frontmatter,
  }))
}

const posts = entries('writing')
const books = entries('books')
const home = readFileSync('dist/index.html', 'utf8')

await test('the fixture build includes filters and book controls without draft assets', () => {
  const dir = 'tests/fixtures/dist'
  const read = (file) => readFileSync(join(dir, file), 'utf8')
  assert.match(read('writing/article/index.html'), /A two-step build/)
  assert.equal(read('covers/article.svg'), printV1('test-article'))
  assert(existsSync(join(dir, 'covers/article.png')))
  assert.match(read('reading/index.html'), /Example volume one/)
  assert.match(read('reading/index.html'), /Example volume three/)
  assert.match(read('index.html'), /id="book-controls"/)
  assert.match(read('writing/index.html'), /id="writing-filters"/)
  assert.match(read('writing/output/index.html'), /Inspect the output/)
  assert(!existsSync(join(dir, 'writing/note')))
  assert(!existsSync(join(dir, 'covers/note.svg')))
  assert(!existsSync(join(dir, 'covers/note.png')))
  for (const file of globSync(['**/*.html', '_astro/*.svg'], { cwd: dir })) {
    assert.doesNotMatch(read(file), /Example volume two|A short build note/, file)
  }
})

await test('only published posts have static pages and unique artwork', () => {
  const svgSet = new Set()
  for (const { id, draft, cover } of posts) {
    const published = !draft
    const base = 'dist/covers/' + id
    assert.equal(existsSync('dist/writing/' + id + '/index.html'), published)
    assert.equal(existsSync(base + '.svg'), published)
    assert.equal(existsSync(base + '.png'), published)
    if (!published) continue
    const print = readFileSync(base + '.svg', 'utf8')
    assert.equal(print, printV1(cover.seed))
    assert(!svgSet.has(print))
    svgSet.add(print)
  }
  assert(!existsSync('dist/rss.xml'))
})
await test('the reading archive and its links appear with the first published book', () => {
  const published = books.some((book) => !book.draft)
  assert.equal(existsSync('dist/reading/index.html'), published)
  assert.equal(home.includes('href="/reading/"'), published)
})

await test('draft books and their illustrated covers stay out of the build', () => {
  const jackets = globSync('dist/_astro/*.svg').map((file) => readFileSync(file, 'utf8'))
  for (const { title, draft } of books) {
    if (!draft) continue
    assert(!home.includes(title))
    assert(!jackets.some((svg) => svg.includes(title)))
  }
})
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
await test('indexing requires a public origin and the sitemap excludes drafts and studio', () => {
  assert(!existsSync('dist/studio/index.html'))
  const site = process.env.SITE_URL
  assert.equal(home.includes('content="noindex"'), !site)
  assert.equal(existsSync('dist/sitemap-0.xml'), Boolean(site))
  if (!site) return
  const sitemap = readFileSync('dist/sitemap-0.xml', 'utf8')
  assert(sitemap.includes(new URL('/writing/', site).href))
  assert(!sitemap.includes('/studio/'))
  for (const { id, draft } of posts) {
    assert.equal(sitemap.includes('/writing/' + id + '/'), !draft)
  }
})
