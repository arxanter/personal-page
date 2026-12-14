import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'

import { bookSources, writingSources } from './lib/sources'

const text = z.string().trim().min(1)
const url = z.url({ protocol: /^https?$/ })
function markdown({ base, pattern }: typeof bookSources) {
  if (!pattern.length) return async () => []
  return glob({
    base,
    pattern,
    generateId: ({ entry }) =>
      z
        .string()
        .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
        .parse(entry.split('/')[0]),
  })
}

const writing = defineCollection({
  loader: markdown(writingSources),
  schema: z
    .object({
      title: text,
      shortTitle: text.optional(),
      summary: text,
      lead: text.optional(),
      tags: z.array(text).default([]),
      published: z.coerce.date(),
      updated: z.coerce.date().optional(),
      kind: z.enum(['article', 'note']),
      draft: z.boolean().default(false),
      preview: z.boolean().default(false),
      cover: z.object({ version: z.literal(1), seed: text }),
      source: z.object({ name: text, language: z.enum(['en', 'ru']), url }).optional(),
      canonical: url.optional(),
    })
    .refine((data) => !data.preview || data.source, 'A preview needs a link to the original.'),
})

const books = defineCollection({
  loader: markdown(bookSources),
  schema: ({ image }) =>
    z.object({
      title: text,
      authors: text,
      finished: z.coerce.date(),
      synopsis: text,
      purchase: url,
      draft: z.boolean().default(false),
      cover: image().optional(),
    }),
})
export const collections = { writing, books }
