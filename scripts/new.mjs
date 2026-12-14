import { randomBytes } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const [kind, slug, ...words] = process.argv.slice(2)
if (!['article', 'note', 'book'].includes(kind) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? '')) {
  console.error('Usage: npm run new -- <article|note|book> <lowercase-slug> [title]')
  process.exit(1)
}
const book = kind === 'book'
const dir = path.join('src', 'content', book ? 'books' : 'writing', slug)
const title = words.join(' ') || slug.replaceAll('-', ' ')
const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid' }).format(new Date())
const fields = book
  ? [
      'authors: "Author name"',
      'finished: ' + date,
      'synopsis: "Describe the book in one sentence."',
      'purchase: https://example.com/',
      '# cover: ./cover.jpg',
    ]
  : [
      'kind: ' + kind,
      'published: ' + date,
      'summary: "Add a short summary."',
      '# shortTitle: "A shorter home page title"',
      '# lead: "Introduce the problem or the outcome."',
      '# tags: [Testing, Playwright]',
      'cover:',
      '  version: 1',
      '  seed: "' + randomBytes(8).toString('hex') + '"',
    ]
await mkdir(dir, { recursive: true })
const file = path.join(dir, 'index.md')
try {
  await writeFile(
    file,
    [
      '---',
      'title: ' + JSON.stringify(title),
      'draft: true',
      ...fields,
      '---',
      '',
      'Start writing here.',
      '',
    ].join('\n'),
    { flag: 'wx' },
  )
  console.log('Created ' + file)
} catch (error) {
  if (error.code !== 'EEXIST') throw error
  console.error('Already exists: ' + file)
  process.exitCode = 1
}
