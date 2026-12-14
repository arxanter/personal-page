---
title: 'A two-step build'
shortTitle: 'Building in two steps'
lead: 'Follow a single file through the build.'
tags: [Builds, HTML]
updated: 2025-02-08
kind: article
summary: 'How a source file becomes a page.'
published: 2025-02-01
cover:
  version: 1
  seed: 'test-article'
source:
  name: Example
  language: en
  url: https://example.com/article
---

## Choose an input

Start with a source file and render the page.

![A source file points to a page.](./diagram.svg 'The build turns one file into a page.')

## Render the page

> **Note** Keep a copy of the input.

```ts file=build.ts {2}
const input = "Hello"
render(input)
```

## Check the result

Open the page in a browser.

### Check the café example

See the [example guide](https://example.com/guide), [all writing](/writing/), or [the input](#choose-an-input).

See also the <a href="https://example.com/reference" rel="nofollow">reference</a>.
