import { satteri, satteriHeadingIdsPlugin } from '@astrojs/markdown-satteri'
import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

import { articleImages, articleMarkup } from './src/lib/article-markup.ts'

const site = process.env.SITE_URL
export default defineConfig({
  site,
  output: 'static',
  build: { inlineStylesheets: 'always' },
  server: { host: '127.0.0.1', port: 8000 },
  vite: { server: { strictPort: true } },
  integrations: site ? [sitemap()] : [],
  markdown: {
    processor: satteri({
      // Assign the usual Astro IDs before adding links that point to them.
      hastPlugins: [satteriHeadingIdsPlugin(), articleMarkup, articleImages],
    }),
    shikiConfig: {
      transformers: [
        {
          name: 'example-annotations',
          pre(node) {
            const file = this.options.meta?.__raw?.match(/\bfile=(\S+)/)?.[1]
            if (file) node.properties.dataFile = file
          },
          line(node, line) {
            const highlights = this.options.meta?.__raw?.match(/\{([\d,]+)\}/)?.[1]
            if (highlights?.split(',').includes(String(line)))
              node.properties.dataHighlight = 'true'
          },
        },
      ],
    },
  },
  devToolbar: { enabled: false },
  image: { layout: 'constrained', responsiveStyles: true },
})
