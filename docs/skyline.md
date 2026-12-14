# Barcelona in type

The [static SVG](../src/pages/skyline.svg.ts) and interactive scene share a [144-column drawing](../src/skyline/scene/architecture.ts). The [palette](../src/skyline/scene/palette.ts) and [geometry](../src/skyline/scene/geometry.ts) apply to both renderers. The scene reserves space using its aspect ratio. An inline script hides the daytime SVG until deferred modules finish loading. On successful startup the controller removes the fallback before it downloads. Without JavaScript, or if the module fails to load, the SVG remains available.

## Clock and controls

[daylight.ts](../src/skyline/scene/daylight.ts) uses the visitor’s clock in `Europe/Madrid`. It estimates sunrise and sunset at 41.39° N, 2.17° E with [NOAA’s solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Taking the UTC offset at noon accounts for daylight saving transitions. The solar and lunar arcs are illustrative. The crescent follows the length of the night, with its reflection fading near the hills. No location permission or time service is needed.

The [home page](../src/pages/index.astro) loads the [controls and clock](../src/skyline/client/controller.ts) in the head so the browser can fetch the module while parsing the page. The module runs after the [figure](../src/components/Skyline.astro) is in the DOM. The [playback loop](../src/skyline/client/playback.ts) constructs the city on first visibility and manages resolution and frame timing. The slider previews a minute of the day. **Live** restores local time. Reduced motion starts the scene paused. A hidden tab or an offscreen scene suspends animation.

[Inline expansion](../src/skyline/client/viewer.ts) reuses the canvases and playback state. On desktop the [CSS](../src/components/Skyline.module.css) caps the size to leave the page scrollable. Narrow screens support horizontal panning while vertical scrolling and browser zoom stay native. Escape inside the figure collapses it.

## Rendering

[panorama.ts](../src/skyline/client/panorama.ts) uses a [static city](../src/skyline/client/layers/city.ts) and four independently scheduled canvas layers. Changes in lighting or pixel density redraw the backdrop. Slider events share a pending frame. Visibility checks skip offscreen strips. The bird layer uses a full clear of its narrow strip. In Chromium, clearing only the previous flock bounds increased main-thread time in the expanded view. The beach clears once after the last night visitor leaves, then checks for arrivals at the water cadence.

During a pointer drag, the renderer caps the scale at 2 below 720 CSS pixels and at 3 on wider screens. It reuses a single transparent city canvas while the daylight or night palette is stable. Dawn and dusk still repaint the city. Release, cancellation, window focus loss or leaving the viewport discards that buffer. The next visible frame renders directly at full resolution. Keyboard adjustments always use full resolution. While paused, time changes reuse the bird, beach and window layers until the lighting or canvas resolution changes. While dragging at a fixed scale, the water layer reprints the strip between the old and new reflection positions. This reuses the existing wave texture. Releasing the slider repaints all rows.

| Layer   | Target rate | Work                                                                                                                                                                                                             |
| ------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Birds   | 30 fps      | [Rotate](../src/skyline/client/layers/birds.ts) two cached parenthesis glyphs per bird. The plane uses SVG text and a separate CSS transform.                                                                    |
| Beach   | 30 fps      | [Walkers and exercise](../src/skyline/client/layers/beach.ts), [cached rider poses on a bicycle made of type](../src/skyline/client/layers/cyclists.ts) and [volleyball](../src/skyline/volleyball/renderer.ts). |
| Water   | 10 fps      | [Shift](../src/skyline/client/layers/water.ts) 14 cached rows of type, then draw highlights and [swimmers or fishing lights](../src/skyline/client/layers/waterfront.ts).                                        |
| Windows | Up to 4 fps | [Fade in](../src/skyline/client/layers/windows.ts) cached copies of the original window glyphs after sunset.                                                                                                     |

[Traffic](../src/skyline/scene/traffic.ts) sets the timings for walkers and cyclists. The [six rallies](../src/skyline/volleyball/rallies.ts) define contact times and player positions for the [simulation](../src/skyline/volleyball/simulation.ts). The ball follows a constant-acceleration arc between touches. The renderer projects court depth separately from jump height. The net uses the same depth axis in both the canvas and the static SVG.

The [promenade](../src/skyline/scene/promenade.ts) uses sheared characters for the paving joints. The [type brush](../src/skyline/client/brush.ts) fits glyphs to the bicycle frame, folding chairs, rods, lines and lanterns. Figures, glow and reflections use canvas primitives.

## Check a change

To refresh the site's 1200 × 630 link preview, start `npm run dev` and run `node scripts/export-preview.mjs` in another terminal with Playwright Chromium installed. The script captures a fixed daytime frame without controls. Commit the updated [PNG](../src/assets/barcelona.png) so the production build can use it without launching a browser.

Start `npm run dev` and install the [Playwright browsers](development.md#checks). Run these commands in another terminal.

```sh
node scripts/measure-skyline.mjs
npm run test:e2e -- --browser=all tests/skyline.spec.ts
```

The canvas gradient and the SVG clip for the birds, plane and trail share the same sky outline. The flight test samples the SVG wings and contrail against the height of each column in the city. The moon test checks that the ridge masks the rising and setting crescent while the TV tower stays clear throughout both solstice nights.

The Chromium benchmark fixes the clock and starting traffic. It samples playback, a quiet night, expansion, a short window and offscreen suspension. For production comparisons, build and preview the site, then pass the preview URL as the first argument to the script. Use the same device and browser for both builds.

- During playback, `city` and `glyphs` should stay at zero. Expect 14 `strips` per `motion` frame, no `beach` clears on a quiet night and no drawing offscreen.
- `clearedMPs` and `birdMPs` estimate millions of pixels cleared per second across all layers and on the bird layer respectively. `waterFrameMs` samples animation callbacks that update the water.
- In the day and night slider runs, expect no repeated clears of the bird, beach or window layers at constant lighting and resolution. The slider runs with playback paused, a real mouse press and 60 scripted input events, one per animation frame. The narrow viewport uses DPR 3 and 4× CPU throttling in desktop Chromium. Check on a physical phone for device-specific behavior.
- Timing pairs show p50 / p95 in milliseconds. `drawMs` measures the animation callback including instrumentation, excluding asynchronous GPU work. `intervalMs` measures the time between browser frames during the drag.
- `layerMiB` and `restoredMiB` estimate the five visible RGBA buffers during and after a drag. `cacheMiB` estimates the additional temporary city buffer. These figures exclude textures and browser overhead.
