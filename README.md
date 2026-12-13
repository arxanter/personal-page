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
npm run new -- book book-slug "Book title"
```

Edit the generated `index.md`. Dates use `YYYY-MM-DD` and set the order. Future dates do not schedule publication.

- **Writing** goes in `src/content/writing/`. Fill in `published` and `summary`. Reference local files in `images/` using relative Markdown paths. Keep the generated `cover.seed` or choose a unique one in the studio.
- **Republications** keep the original date, `source.name`, `source.language` (`en` or `ru`) and `source.url`. A public `preview: true` links to the original. Remove the flag when the full English text is ready. Set `canonical` only to prefer another URL.
- **Books** go in `src/content/books/`. Set `authors`, `finished`, `synopsis`, `purchase` and optionally `cover` (e.g. `./cover.jpg`). Write your reflection in the body. The first published book enables the archive.

Preview locally, set `draft: false` and run `npm run verify`. Drafts and their assets stay out of the build. Anyone with repository access can read committed drafts.

## Checks

- `npm run verify` checks formatting, lint and types, builds both the site and [fixtures](tests/fixtures/), and runs Node tests.
- `npm run format` formats the project. Hooks check staged files and Conventional Commits.
- `npx playwright install chromium` installs the browser for `npm run test:e2e`. Tests use fixtures on port 8001. Install Firefox and WebKit too for `npm run test:e2e -- --browser=all`.

## Build and hosting

Stop the dev server, run `npm run build`, then `npm run preview`. [Cloudflare Workers Static Assets](wrangler.jsonc) serves `dist/`.

Set `SITE_URL` to the final HTTPS origin for canonical URLs, social images and a sitemap. Without it, pages carry `noindex` and the sitemap is omitted. Test with `SITE_URL=https://example.com npm test`.
