import { getCollection, type CollectionEntry } from 'astro:content'

import { printV1 } from './print'
import { bookSources, writingSources } from './sources'

export type Post = CollectionEntry<'writing'>
export type Book = CollectionEntry<'books'>

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
export const formatDate = (date: Date) => dateFormat.format(date)
export const isoDate = (date: Date) => date.toISOString().slice(0, 10)

export function readingMinutes(post: Post) {
  const prose = (post.body ?? '')
    .replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '')
    .replace(/<!--.*?-->|\]\([^)]+\)/g, ' ')
  const words = [post.data.lead, prose].join(' ').match(/[\p{L}\p{N}]+/gu)?.length ?? 0
  return Math.max(1, Math.ceil(words / 220))
}

export function nextPost(posts: Post[], index: number) {
  const current = posts[index]
  const others = [...posts.slice(index + 1), ...posts.slice(0, index)]
  return (
    others.find((post) => post.data.tags.some((tag) => current.data.tags.includes(tag))) ??
    others[0]
  )
}
const visible = (entry: Book | Post) => import.meta.env.DEV || !entry.data.draft

export async function getPosts() {
  if (!writingSources.pattern.length) return []
  const entries = await getCollection('writing', visible)
  return entries.sort((a, b) => b.data.published.getTime() - a.data.published.getTime())
}

export async function getBooks() {
  if (!bookSources.pattern.length) return []
  const entries = await getCollection('books', visible)
  return entries.sort(
    (a, b) =>
      b.data.finished.getTime() - a.data.finished.getTime() ||
      a.data.title.localeCompare(b.data.title, 'en'),
  )
}

export async function coverPaths() {
  const seen = new Map<string, string>()
  return (await getPosts()).map((post) => {
    const svg = printV1(post.data.cover.seed)
    const previous = seen.get(svg)
    if (previous)
      throw new Error(
        'Duplicate cover for ' + post.id + ' and ' + previous + '. Pick a different seed.',
      )
    seen.set(svg, post.id)
    return { params: { id: post.id }, props: { svg } }
  })
}
