import { globSync, readFileSync } from 'node:fs'

import { parseFrontmatter } from 'astro/markdown'

// Filtering after import would leave draft images in the public asset directory.
function sources(folder: string) {
  const base = './src/content/' + folder
  const pattern = import.meta.env.DEV
    ? '*/index.md'
    : globSync('*/index.md', { cwd: base }).filter((entry) => {
        const { frontmatter } = parseFrontmatter(readFileSync(base + '/' + entry, 'utf8'))
        return frontmatter.draft !== true
      })
  return { base, pattern }
}
export const bookSources = sources('books')
export const writingSources = sources('writing')
