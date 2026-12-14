# Anton Zhedik · Personal site

An Astro site for articles, notes and a reading log. The [Barcelona skyline](docs/skyline.md) follows local time and works as a static SVG without JavaScript.

## Run locally

Use Node.js 26 (`nvm use`) and npm 11.10 or later.

```sh
npm ci
npm run hooks:install
npm run dev
```

Open [the site](http://127.0.0.1:8000/) or the [cover studio](http://127.0.0.1:8000/studio/). Collections start empty on a fresh checkout. Local development shows drafts.

## Publish an entry

Create a draft with one of these commands.

```sh
npm run new -- article faster-builds "Faster builds"
npm run new -- note review-queues "A note on review queues"
npm run new -- book book-slug "Book title" --finished 2026-03-08
```

Edit the generated `index.md`. Dates use `YYYY-MM-DD` and set the order. Future dates do not schedule publication.

- **Writing** goes in `src/content/writing/`. Fill in `published` and `summary`. Reference local files in `images/` using relative Markdown paths. Keep the generated `cover.seed` or choose a unique one in the studio.
- **Republications** keep the original date, `source.name`, `source.language` (`en` or `ru`) and `source.url`. A public `preview: true` links to the original. Remove the flag when the full English text is ready. Set `canonical` only to prefer another URL.
- **Books** go in `src/content/books/`. Set `finished`, `authors`, `synopsis` and `purchase`. To add a cover, keep the original beside the entry and set `cover` (e.g. `./cover.jpg`). Astro generates the responsive images at build time. Write your own reflection below the closing `---` when you have one. The first published book enables the archive.

Preview locally, set `draft: false` and run `npm run verify`. Drafts and their assets stay out of the build. Anyone with repository access can read committed drafts.

### Format an article

The folder name is the permanent URL slug under `/writing/`. Keep it when editing a title. The archive uses the full title and summary. These optional fields customize the home page and article.

```yaml
shortTitle: 'Faster builds'
lead: 'Our builds took ten minutes. Most of that time went into rebuilding unchanged files.'
tags: [Builds, JavaScript]
updated: 2026-03-08
```

The first tag labels the home page card for articles. Shared tags help choose the next post. Set `updated` after a substantial revision. Reading time estimates prose at 220 words per minute. Three or more level-two headings generate a collapsible table of contents. Use level three for individual steps.

- Give a standalone image a visible caption with `![Description](./images/example.png "What to notice in the image.")`. The description remains the alt text.
- Keep original PNG and JPEG files alongside the post. Astro generates AVIF and WebP variants at build time. Captioned figures can use up to 800 CSS pixels, other images up to 700. The browser selects a resolution for the screen, up to 2× the column width or the original size, whichever is smaller. SVG artwork stays vector.
- Start a blockquote with `> **Note**`, `> **Important**` or `> **Key takeaway**` to highlight it.
- Add `file=build.ts {2,4}` after the language on a code fence to label the file and highlight lines 2 and 4. Listings over 30 lines appear in a disclosure. Include a short excerpt first if it helps explain the code.

## Checks

- `npm run verify` checks formatting, lint and types, builds both the site and [fixtures](tests/fixtures/), and runs Node tests.
- `npm run format` formats the project. Hooks check staged files and Conventional Commits.
- `npx playwright install chromium` installs the browser for `npm run test:e2e`. Tests use fixtures on port 8001. Install Firefox and WebKit too for `npm run test:e2e -- --browser=all`.

## Build and hosting

Stop the dev server, run `npm run build`, then `npm run preview`. [Cloudflare Workers Static Assets](wrangler.jsonc) serves `dist/`.

Set `SITE_URL` to the public HTTPS origin at build time for canonical URLs, social images, article structured data and a sitemap. Without it, pages carry `noindex` and the sitemap is omitted. Development pages always carry `noindex`.

For [Cloudflare Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), open the worker’s **Settings → Build → Build variables and secrets**. Add `SITE_URL` with your production origin, save and rebuild. Runtime variables in `wrangler.jsonc` do not reach the Astro build. Keep the variable unset for private previews.

For local builds or another CI provider, pass it to the build command. Replace the example origin before deployment.

```sh
SITE_URL=https://example.com npm run build
SITE_URL=https://example.com npm test
```
