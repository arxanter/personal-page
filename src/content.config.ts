import { glob, type Loader } from 'astro/loaders'
import { z } from 'astro/zod'
import { defineCollection } from 'astro:content'

import { bookSources, writingSources } from './lib/sources'

const text = z.string().trim().min(1)
const url = z.url({ protocol: /^https?$/ })
function markdown({ base, pattern }: typeof bookSources) {
  if (!pattern.length) return async () => []
  const loader = glob({
    base,
    pattern,
    generateId: ({ entry }) =>
      z
        .string()
        .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
        .parse(entry.split('/')[0]),
  })
  if (base !== writingSources.base) return loader

  // Reuse the local assets that Markdown collected for this entry. No second
  // media glob, so drafts and unreferenced files stay out of the build.
  return {
    ...loader,
    load(context) {
      return loader.load({
        ...context,
        store: {
          ...context.store,
          set(entry) {
            const pictures: { src: string }[] =
              entry.rendered?.metadata?.frontmatter?.pictures ?? []
            return context.store.set({
              ...entry,
              data: { ...entry.data, pictures },
              imageImports: [
                ...(entry.imageImports ?? []),
                ...pictures.map((_, i) => ['pictures', i, 'src']),
              ],
            })
          },
        },
      })
    },
  } satisfies Loader
}

const writing = defineCollection({
  loader: markdown(writingSources),
  schema: ({ image }) =>
    z
      .object({
        pictures: z
          .array(z.object({ src: image(), alt: z.string(), wide: z.boolean() }))
          .default([]),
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
      finished: z.union([z.date(), z.iso.date().transform((date) => new Date(date))]),
      synopsis: text,
      purchase: url,
      draft: z.boolean().default(false),
      cover: image().optional(),
    }),
})
export const collections = { writing, books }
