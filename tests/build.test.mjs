import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, globSync, mkdtempDisposableSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { test } from 'node:test'

import { parseFrontmatter } from 'astro/markdown'
import sharp from 'sharp'

import config from '../astro.config.mjs'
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

await test('article metadata uses the public origin and the full title', () => {
  const html = readFileSync('tests/fixtures/dist/writing/article/index.html', 'utf8')
  const json = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1]
  const site = process.env.SITE_URL
  assert.equal(Boolean(json), Boolean(site))
  assert.equal(html.includes('content="noindex"'), !site)
  if (!site) return
  const article = JSON.parse(json)
  assert.equal(article['@type'], 'BlogPosting')
  assert.equal(article.headline, 'A two-step build')
  assert.deepEqual(article.keywords, ['Builds', 'HTML'])
  assert.equal(article.author.name, 'Anton Zhedik')
  assert.equal(article.datePublished, '2025-02-01')
  assert.equal(article.dateModified, '2025-02-08')
  assert.equal(article.url, new URL('/writing/article/', site).href)
  assert.equal(article.image, new URL('/covers/article.png', site).href)
})

await test('long examples retain their code in native disclosures and captions are opt-in', async () => {
  const renderer = await config.markdown.processor.createRenderer({
    shikiConfig: config.markdown.shikiConfig,
  })
  const lines = Array.from({ length: 31 }, (_, i) => 'line ' + (i + 1))
  const { code } = await renderer.render(
    [
      '![plain](./plain.svg)',
      '',
      '![alt](./diagram.svg "One & two")',
      '',
      '```text file=report.txt',
      ...lines,
      '```',
    ].join('\n'),
    { frontmatter: { kind: 'article' } },
  )
  assert.equal(code.match(/<figure>/g)?.length, 1)
  assert.match(code, /<figcaption>One &amp; two<\/figcaption>/)
  assert.match(code, /<details><summary>Full example · report.txt · 31 lines<\/summary>/)
  assert.match(code, /line 31/)
})

await test('local images fit the article, retain captions and have matching AVIF and WebP files', async () => {
  const dir = 'tests/fixtures/dist'
  const html = readFileSync(join(dir, 'writing/output/index.html'), 'utf8')
  assert.doesNotMatch(html, /article-picture:/)
  assert.match(html, /<\/picture><figcaption>The output spans the full figure\.<\/figcaption>/)
  const pictures = html.match(/<picture>.*?<\/picture>/g)
  assert.equal(pictures.length, 3)
  const files = new Map()
  for (const [index, picture] of pictures.entries()) {
    const width = [800, 700, 480][index]
    const max = [1600, 1400, 480][index]
    assert.match(picture, /<source type="image\/avif"/)
    assert.match(picture, /<img src="[^"]+\.webp"/)
    assert.match(picture, /loading="lazy" decoding="async"/)
    assert.equal(picture.split('sizes="min(88vw, ' + width + 'px)"').length - 1, 2)
    const sets = Array.from(picture.matchAll(/srcset="([^"]+)"/g), (match) => match[1])
    assert.equal(sets.length, 2)
    for (const [i, set] of sets.entries()) {
      const candidates = set.split(', ')
      assert(candidates.at(-1).endsWith(' ' + max + 'w'))
      for (const candidate of candidates) {
        const [file, descriptor] = candidate.split(' ')
        assert(file.endsWith(i === 0 ? '.avif' : '.webp'))
        assert(parseInt(descriptor) <= max)
        files.set(file, descriptor)
      }
    }
  }
  await Promise.all(
    Array.from(files, async ([file, descriptor]) => {
      const metadata = await sharp(join(dir, file)).metadata()
      assert.equal(descriptor, metadata.width + 'w')
    }),
  )
  assert.deepEqual(globSync('_astro/{preview,crop}*.{png,jpg}', { cwd: dir }), [])
})

await test('the fixture build includes filters and book controls without draft assets', () => {
  const dir = 'tests/fixtures/dist'
  const read = (file) => readFileSync(join(dir, file), 'utf8')
  assert.match(read('writing/article/index.html'), /A two-step build/)
  assert.equal(read('covers/article.svg'), printV1('test-article'))
  assert(existsSync(join(dir, 'covers/article.png')))
  const reading = read('reading/index.html')
  assert.match(reading, /Example volume one/)
  assert.match(reading, /A useful introduction/)
  assert.match(reading, /Example volume three/)
  const jacket = reading.match(/<article id="first"[^>]*><img [^>]+>/)?.[0]
  assert(jacket)
  const candidates = jacket.match(/srcset="([^"]+)"/)?.[1].split(', ')
  assert.deepEqual(
    candidates?.map((candidate) => candidate.split(' ').at(-1)),
    ['144w', '210w', '288w', '432w', '500w'],
  )
  assert.deepEqual(
    [...reading.matchAll(/<time datetime="([^"]+)"/g)].map((match) => match[1]),
    ['2025-02-05', '2024-06-02'],
  )
  assert.match(read('index.html'), /id="book-controls"/)
  assert.match(read('writing/index.html'), /id="writing-filters"/)
  assert.match(read('writing/output/index.html'), /Inspect the output/)
  assert(!existsSync(join(dir, 'writing/note')))
  assert(!existsSync(join(dir, 'covers/note.svg')))
  assert(!existsSync(join(dir, 'covers/note.png')))
  assert.deepEqual(globSync('_astro/draft-only*', { cwd: dir }), [])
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
