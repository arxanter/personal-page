# Anton Zhedik · Personal site

An English-language Astro site for articles, notes and a reading log. Markdown lives in Git. The [Barcelona skyline](docs/skyline.md) follows local time and has a static SVG fallback.

## Run locally

Use Node.js 26 and npm 11.10 or later. With nvm, run `nvm use` to select the version in [.nvmrc](.nvmrc).

```sh
npm ci
npm run hooks:install
npm run dev
```

Open [the site](http://127.0.0.1:8000/) or [the cover studio](http://127.0.0.1:8000/studio/). The server uses a fixed port. A fresh checkout starts with empty collections. Local development includes drafts.

## Publish an entry

Choose one command. Each creates a new draft and refuses to overwrite an existing entry.

```sh
npm run new -- article faster-builds "Faster builds"
npm run new -- note review-queues "A note on review queues"
npm run new -- book book-slug "Book title"
```

Edit `index.md` in the new folder. Dates use `YYYY-MM-DD` and determine order. Future dates do not delay publication.

- **Articles and notes** live in `src/content/writing/`. Set `published` and `summary`. Keep images under `images/` and reference them with relative Markdown paths. The generated `cover.seed` reproduces the artwork at every size. Use the studio to try another seed before publishing. Duplicate covers fail the build.
- **Republications** retain the original date and link. Set `source.name`, `source.language` (`en` or `ru`) and `source.url`. A preview is public and links to the original. Remove `preview: true` once the full English text is ready. Set `canonical` only if another URL should be preferred.
- **Books** live in `src/content/books/`. Add `authors`, `finished`, `synopsis`, a `purchase` URL and an optional local `cover` such as `./cover.jpg`. Write the personal reflection in the body.

Review locally, set `draft: false` and run `npm test`. The first published book enables the reading archive. Drafts and their assets stay out of the build, but anyone with repository access can read their source.

## Checks

- `npm run verify` checks formatting, runs type-aware Oxlint, Stylelint, Astro Check and TypeScript, then builds the site and runs Node tests. The tests also build the [fixtures](tests/fixtures/) in a separate directory so draft filtering is covered even with empty local collections.
- `npm run format` applies Oxfmt. Lefthook formats staged files, checks project types and lints staged code. Commitlint expects Conventional Commits such as `fix(reading): restore keyboard navigation`.
- `npm run test:e2e` starts a separate Astro server on port 8001 using [test fixtures](tests/fixtures/) and the real site components. Install Chromium once with `npx playwright install chromium`. For all three browsers, also install `firefox` and `webkit` and run `npm run test:e2e -- --browser=all`.

[.npmrc](.npmrc) saves exact versions and applies a seven-day minimum release age when resolving packages. Review and commit both npm manifests together. Use `npm ci` to reproduce the locked dependency tree.

## Build and hosting

Run `npm run build` and serve `dist/` with `npm run preview`. Stop the dev server first. [Cloudflare Workers Static Assets](wrangler.jsonc) serves the same directory.

Set `SITE_URL` to the final HTTPS origin for canonical URLs, social images and a sitemap. Without it, pages carry `noindex` and the sitemap is omitted. Test the public build locally with `SITE_URL=https://example.com npm test`.

Before launch, review the public article previews and verify mail delivery to `contact@arxanter.com`.
