# Working on the site

See the [project guidelines](../AGENTS.md), [content schemas](../src/content.config.ts) and [skyline rendering notes](skyline.md).

## Run locally

Use Node.js 26 (`nvm use`) and npm 11.10 or later.

```sh
npm ci
npx lefthook install
npm run dev
```

Open [the site](http://127.0.0.1:8000/) or the [cover studio](http://127.0.0.1:8000/studio/). Local development shows drafts.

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
- **Books** go in `src/content/books/`. Set `finished`, `authors`, `synopsis` and `purchase`. To add a cover, keep the original beside the entry and set `cover` (e.g. `./cover.jpg`). Astro generates the responsive images at build time. Write your own reflection below the closing `---` when you have one. The first published book enables the archive. The home page links to the five most recent books. The archive includes the synopsis and any reflection.

Set `draft: false` and merge the entry into `main` to publish it through [Cloudflare](#automatic-deployment-with-cloudflare). Drafts and their assets stay out of the build. Anyone with repository access can read committed drafts.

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

`npm run verify` runs `npm run check` followed by `npm test`.

- `npm run check` checks formatting, Astro and TypeScript types, and lint rules for code and styles. Use `npm run format` to apply formatting fixes.
- `npm test` builds the [fixtures](../tests/fixtures/) and runs the Node tests for the generated pages, draft creation and panorama.
- `npm run test:e2e` runs Playwright separately. It starts the fixture site on port 8001. Set `E2E_PORT` if that port is busy. Install Chromium once with `npx playwright install chromium`. Install Firefox and WebKit too for `npm run test:e2e -- --browser=all`.

## Build and hosting

`npm run build` generates `dist/` from the site's content and [checks the output](../tests/production.mjs) for published pages, cover art, draft exclusion and indexing. Stop the dev server before building locally. Use `npm run preview` to inspect the result.

Astro inlines page styles. The build checks that the home page has no external stylesheets and that its HTML and directly referenced scripts total at most 40 KiB after gzip compression. Images are measured separately in the browser. The [Cloudflare cache rule](../public/_headers) applies only to hashed assets under `/_astro/`. Keep files with stable names outside that directory.

Client JavaScript ships with public source maps in `/_astro/`. DevTools can open the original TypeScript, including scripts from Astro components. Inline modules link to maps from the site root so they also work on nested pages. The local cover studio is excluded.

### Automatic deployment with Cloudflare

In [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages), choose **Create application → GitHub** and select `arxanter/personal-page`. To connect an existing `personal-page` Worker, use **Settings → Build**. Use these [Workers Builds settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

| Setting           | Value                               |
| ----------------- | ----------------------------------- |
| Worker name       | `personal-page`                     |
| Root directory    | `/`                                 |
| Production branch | `main`                              |
| Build command     | `npm run verify && npm run build`   |
| Deploy command    | `npx --yes wrangler@4.171.1 deploy` |

Cloudflare reads the Node version from `.nvmrc` and the npm version from `package.json`. Every push to `main` triggers verification and a production build. Once both succeed, Cloudflare publishes `dist/` using [Workers Static Assets](../wrangler.jsonc).

Under **Settings → Build → Build variables and secrets**, set `SITE_URL` to the final public HTTPS origin, without a path. Use the Worker’s `workers.dev` URL or [attach a custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). Run a new build after changing the origin. Astro uses it for canonical URLs, social images, article structured data and the sitemap. Builds without it carry `noindex` and omit the sitemap. Leave it unset for preview builds that should stay out of search results.
