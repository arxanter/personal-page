# Personal site

A static personal website for publishing articles, short notes and a reading log. Astro builds the pages from Markdown, with TypeScript and CSS Modules for the interactive components. Cloudflare Workers serves the generated files.

## How it works

- The [Barcelona skyline](docs/skyline.md) uses the same drawing for a static SVG and an animated canvas. The lighting follows local time, and each layer redraws at its own rate.
- A [seeded generator](src/lib/print.ts) draws a unique SVG cover for each article. The same seed reproduces the artwork across builds.
- The [content loader](src/lib/sources.ts) excludes drafts before importing media, keeping unpublished images out of the public build.

Reading and navigation work without JavaScript.

[Development](docs/development.md) · [Publishing](docs/development.md#publish-an-entry) · [Deployment](docs/development.md#build-and-hosting)
