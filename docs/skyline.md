# Barcelona in type

The [static SVG](../src/pages/skyline.svg.ts) and interactive scene share a [144-column drawing](../src/lib/skyline.ts). Edit the landmarks and palette there. The SVG stays visible until the canvas is ready and remains the fallback without JavaScript.

## Clock and controls

[daylight.ts](../src/lib/daylight.ts) uses the visitor’s clock in `Europe/Madrid`. It estimates sunrise and sunset at 41.39° N, 2.17° E with [NOAA’s solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Taking the UTC offset at noon accounts for daylight saving transitions. No location permission or time service is needed.

[Skyline.astro](../src/components/Skyline.astro) keeps the clock separate from playback. The slider previews a minute of the day. **Live** restores local time. Reduced motion starts the scene paused. A hidden tab or an offscreen scene suspends animation.

[Inline expansion](../src/scripts/skyline-viewer.ts) reuses the canvases and playback state. On desktop the [CSS](../src/components/Skyline.module.css) caps the size to leave the page scrollable. Narrow screens support horizontal panning while vertical scrolling and browser zoom stay native. Escape inside the figure collapses it.

## Rendering

[panorama.ts](../src/scripts/panorama.ts) uses a static city and four independently scheduled canvas layers. Changes in lighting or pixel density redraw the backdrop. Slider events share a pending frame. Visibility checks skip offscreen strips.

| Layer   | Target rate | Work                                                                                                                                                |
| ------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Birds   | 30 fps      | Daytime flight. The plane uses a separate CSS transform.                                                                                            |
| Beach   | 30 fps      | [Walkers and exercise](../src/scripts/beach.ts), [cached cycling poses](../src/scripts/cyclists.ts) and [volleyball](../src/scripts/volleyball.ts). |
| Water   | 10 fps      | Shift 14 cached rows of type, then draw highlights and [swimmers or fishing lights](../src/scripts/waterfront.ts).                                  |
| Windows | Up to 4 fps | Change individual lights after sunset.                                                                                                              |

[Traffic](../src/lib/traffic.ts) sets the timings for walkers and cyclists. The [volleyball simulation](../src/lib/volleyball.ts) defines six rallies, contact times and player positions. The ball follows a constant-acceleration arc between touches. The renderer projects court depth separately from jump height.

## Check a change

Start `npm run dev` and install the [Playwright browsers](../README.md#checks). Run these commands in another terminal.

```sh
node scripts/measure-skyline.mjs
npm run test:e2e -- --browser=all tests/skyline.spec.ts
```

The Chromium benchmark fixes the clock and starting traffic. It samples six seconds each at night, at noon, expanded and in a short window, then 1.5 seconds offscreen. Compare runs on the same device and browser.

- During steady playback, `city` and `glyphs` should stay at zero. Expect 14 `strips` per `motion` frame.
- Offscreen, all drawing counters should be zero.
- `clearedMPs` measures canvas area cleared in millions of pixels per second. Main thread and script times include instrumentation and exclude GPU work.
