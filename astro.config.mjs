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
  vite: {
    server: { strictPort: true },
    environments: { client: { build: { sourcemap: true } } },
    plugins: [
      {
        name: 'client-source-maps',
        applyToEnvironment: (env) => env.name === 'client',
        generateBundle(_, bundle) {
          for (const chunk of Object.values(bundle)) {
            if (chunk.type !== 'chunk' || !chunk.sourcemapFileName) continue
            if (chunk.facadeModuleId?.includes('/src/pages/studio/')) {
              delete bundle[chunk.sourcemapFileName]
              continue
            }
            // Astro inlines small modules. Relative map URLs would resolve against the page.
            chunk.code = chunk.code.replace(
              /\/\/# sourceMappingURL=.+$/,
              '//# sourceMappingURL=/' + chunk.sourcemapFileName,
            )
          }
        },
      },
    ],
  },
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
