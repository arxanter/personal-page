import sitemap from '@astrojs/sitemap'
import { defineConfig } from 'astro/config'

const site = process.env.SITE_URL
export default defineConfig({
  site,
  output: 'static',
  server: { host: '127.0.0.1', port: 8000 },
  vite: { server: { strictPort: true } },
  integrations: site ? [sitemap()] : [],
  devToolbar: { enabled: false },
  image: { layout: 'constrained', responsiveStyles: true },
})
