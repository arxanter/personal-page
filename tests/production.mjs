import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'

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

await test('home styles are inline and HTML plus direct scripts fit in 40 KiB gzipped', () => {
  assert.doesNotMatch(home, /<link\b[^>]*rel="stylesheet"/)
  const scripts = new Set(
    Array.from(home.matchAll(/<script\b[^>]*\bsrc="(\/_astro\/[^"]+)"/g), (match) => match[1]),
  )
  let bytes = gzipSync(home).length
  for (const src of scripts) bytes += gzipSync(readFileSync(join('dist', src))).length
  assert(bytes <= 40 * 1024, `Home HTML and scripts total ${bytes} bytes gzipped`)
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
