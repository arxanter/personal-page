import config from '../../astro.config.mjs'

// Use the real pages with a separate content root and Astro cache.
export default {
  ...config,
  srcDir: '../../src',
  publicDir: '../../public',
}
