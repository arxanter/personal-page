import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

import sharp from 'sharp'

import config from '../astro.config.mjs'
import { printV1 } from '../src/lib/print.ts'

const dir = 'tests/fixtures/dist'
const read = (file) => readFileSync(join(dir, file), 'utf8')

await test('external and inline modules link to public client source maps', () => {
  const maps = globSync('_astro/*.js.map', { cwd: dir })
  const linked = new Set()
  for (const file of globSync(['**/*.html', '_astro/*.js'], { cwd: dir })) {
    for (const [, url] of read(file).matchAll(/\/\/# sourceMappingURL=([^\s<]+)/g)) {
      assert.match(url, /^\/_astro\/.+\.js\.map$/)
      linked.add(url.slice(1))
    }
  }
  assert.ok(maps.length > 0)
  assert.deepEqual(linked, new Set(maps))
  for (const file of maps) {
    const map = JSON.parse(read(file))
    assert.ok(map.mappings.length > 0)
    assert.ok(map.sources.some((source) => source.includes('/src/')))
    for (const [index, source] of map.sources.entries()) {
      assert.doesNotMatch(source, /\/src\/(?:content|pages\/studio)\//)
      assert.ok(map.sourcesContent[index], source)
    }
  }
})

await test('robots.txt allows crawling and advertises only a published sitemap', () => {
  const site = process.env.SITE_URL
  const rules = read('robots.txt').split('\n').filter(Boolean)
  const expected = ['User-agent: *', 'Allow: /']
  if (site) expected.push('Sitemap: ' + new URL('/sitemap-index.xml', site).href)
  assert.deepEqual(rules, expected)
  assert.equal(existsSync(join(dir, 'sitemap-index.xml')), Boolean(site))
})

await test('site previews use the Barcelona panorama and articles keep their own covers', async () => {
  const site = process.env.SITE_URL
  const home = read('index.html')
  const preview = (html) => html.match(/property="og:image" content="([^"]+)"/)?.[1]
  assert.match(home, /property="og:type" content="website"/)
  assert.equal(Boolean(preview(home)), Boolean(site))
  if (!site) return

  const image = new URL(preview(home))
  assert.equal(image.origin, new URL(site).origin)
  const { format, width, height } = await sharp(join(dir, image.pathname)).metadata()
  assert.deepEqual([format, width, height], ['png', 1200, 630])
  for (const html of [home, read('writing/index.html'), read('reading/index.html')]) {
    assert.equal(preview(html), image.href)
    assert.ok(html.includes('name="twitter:image" content="' + image.href + '"'))
  }
  assert.equal(
    preview(read('writing/article/index.html')),
    new URL('/covers/article.png', site).href,
  )
})

await test('article metadata uses the public origin and the full title', () => {
  const html = read('writing/article/index.html')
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
  const html = read('writing/output/index.html')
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

await test('the fixture build includes filters and two books without redundant navigation or draft assets', () => {
  assert.match(read('writing/article/index.html'), /A two-step build/)
  assert.equal(read('covers/article.svg'), printV1('test-article'))
  assert(existsSync(join(dir, 'covers/article.png')))
  const reading = read('reading/index.html')
  assert.match(reading, /Example volume one/)
  assert.match(reading, /A useful introduction/)
  assert.match(reading, /Example volume three/)
  const jacket = reading.match(
    /<article id="first"[^>]*><span data-book-cover[^>]*>\s*<img [^>]+>/,
  )?.[0]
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
  const home = read('index.html')
  const thumbnail = home.match(/<span data-book-cover[^>]*>\s*<img [^>]+>/)?.[0]
  assert(thumbnail)
  assert.deepEqual(thumbnail.match(/\b\d+w\b/g), ['54w', '82w', '108w', '164w', '246w'])
  assert.match(home, /href="\/reading\/#third"/)
  assert.match(home, /href="\/reading\/#first"/)
  assert.doesNotMatch(home, /id="book-controls"/)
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
