# Personal site

- Keep public text, metadata and accessible labels in English. Preserve the compact home page with contact links, no menu and no logo. Interior pages keep their navigation.
- Use Astro and TypeScript. Keep reading and navigation usable without JavaScript. Colocate CSS Modules with their components. Reserve `src/styles/global.css` for tokens and base styles. Use semantic selectors or data attributes for interaction and tests.
- Follow the [publishing workflow](docs/development.md#publish-an-entry) and [content schemas](src/content.config.ts). Preserve original attribution and existing cover seeds. Filter drafts [before importing assets](src/lib/sources.ts).
- Keep local sample posts, notes, books and their media out of Git. Use synthetic data in [tests/fixtures](tests/fixtures/) for browser tests.
- For panorama changes, follow [the rendering notes](docs/skyline.md). Preserve the Madrid clock, reduced motion, offscreen pause, inline expansion and static fallback.
- Use npm with exact versions and commit the lockfile. Run `npm run verify` before handoff. For UI changes, run `npm run test:e2e` and check mobile, desktop and keyboard access. Use Conventional Commits.
