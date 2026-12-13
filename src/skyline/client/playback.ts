import { lightAt, type barcelonaTime } from '../scene/daylight'
import { width, layers } from '../scene/geometry'
import { panorama, type Contexts } from './panorama'

export function createPlayback(
  scene: HTMLElement,
  contexts: Contexts,
  onVisibility: (active: boolean) => void,
) {
  let view: ReturnType<typeof panorama> | undefined
  let paused = true,
    visible = false,
    seconds = 0
  let time: ReturnType<typeof barcelonaTime> | undefined
  let minutes = 0
  let lastLights = 0
  let lastSlowFrame = 0
  let lastFrame = 0

  let frame = 0,
    motionTimer: number | undefined
  let preview = false,
    needsPaint = true
  let scale = 0,
    targetScale = 0
  const active = () => visible && !document.hidden
  const narrow = matchMedia('(width < 720px)')
  const onscreen = new Set<Element>()

  function setTime(next: number, day: ReturnType<typeof barcelonaTime>, dragging: boolean) {
    needsPaint ||= next !== minutes || time?.sunrise !== day.sunrise || time.sunset !== day.sunset
    time = day
    minutes = next
    preview = dragging
    requestDraw()
  }
  function requestDraw() {
    if (active() && !frame) frame = requestAnimationFrame(draw)
  }

  function draw(now: number) {
    frame = 0
    if (!active()) return
    window.clearTimeout(motionTimer)
    if (!targetScale || !time || !view) return
    const densityLimit = preview ? Math.min(narrow.matches ? 2 : 3, targetScale) : targetScale
    const resized = scale !== densityLimit
    if (resized) {
      scale = densityLimit
      for (const { id, top, size } of layers) {
        const layer = contexts[id]
        const canvas = layer.canvas
        const density = id === 'lights' ? Math.min(3, scale) : scale
        const pixels = Math.round(width * density)
        if (canvas.width !== pixels) {
          canvas.width = pixels
          canvas.height = Math.round(size * density)
        }
        const sy = canvas.height / size
        layer.setTransform(density, 0, 0, sy, 0, -top * sy)
      }
      needsPaint = true
    }
    const refresh = needsPaint
    let actorsChanged = false
    if (refresh) {
      const light = lightAt(minutes, time)
      actorsChanged = view.paint(light, preview, resized)
      scene.style.setProperty('--trail', light.night > 0.7 ? '#fcfaf5' : '#172a43')
      scene.toggleAttribute('data-ready', true)
      needsPaint = false
    }
    if (lastFrame && !paused) seconds += Math.min(now - lastFrame, 200) / 1000
    lastFrame = now
    // Only the two narrow strips need the higher cadence.
    if (refresh || (onscreen.has(contexts.movement.canvas) && now - lastSlowFrame >= 84)) {
      view.animate(seconds)
      lastSlowFrame = now
    }
    if (paused && !actorsChanged) return
    if (actorsChanged || (onscreen.has(contexts.lights.canvas) && now - lastLights >= 240)) {
      view.illuminate(seconds, actorsChanged)
      lastLights = now
    }
    const fast = view.animateFast(
      seconds,
      actorsChanged || onscreen.has(contexts.birds.canvas),
      actorsChanged || onscreen.has(contexts.beach.canvas),
    )
    if (!paused) motionTimer = window.setTimeout(requestDraw, fast ? 26 : 95)
  }

  function syncFlight() {
    scene.toggleAttribute('data-playing', active() && !paused)
  }

  function sync() {
    syncFlight()
    if (active()) {
      // Avoid constructing the city when the reader starts below the panorama.
      view ??= panorama(contexts)
    } else {
      lastFrame = 0
      cancelAnimationFrame(frame)
      frame = 0
      window.clearTimeout(motionTimer)
    }
    onVisibility(active())
  }
  function pause(value: boolean) {
    lastFrame = 0
    paused = value
    syncFlight()
    requestDraw()
  }
  function finishPreview() {
    if (!preview) return
    preview = false
    view?.releaseCity()
    // Always reprint at full precision, including when both scales are equal.
    needsPaint = true
    requestDraw()
  }

  document.addEventListener('visibilitychange', sync)
  // An enlarged city can be several screens tall. Skip offscreen strips.
  const visibility = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) onscreen.add(target)
      else onscreen.delete(target)
    }
    const next = onscreen.has(scene)
    if (visible !== next) {
      visible = next
      sync()
    } else if (visible && !paused) requestDraw()
  })
  visibility.observe(scene)
  for (const { id } of layers) if (id !== 'skyline') visibility.observe(contexts[id].canvas)
  function resize(sceneWidth: number) {
    const expanded = scene.closest('[data-expanded]')
    const pixels = sceneWidth * window.devicePixelRatio
    // Quantise resolution so an ordinary resize does not continuously reprint the city.
    const max = expanded ? (narrow.matches ? 4 : 5) : 2
    targetScale = Math.min(max, Math.max(1.5, Math.ceil(pixels / width)))
    if (targetScale !== scale) requestDraw()
  }
  new ResizeObserver(([entry]) => resize(entry.contentRect.width)).observe(scene)

  function start() {
    // Prime the clock and resolution without waiting for the first observer callbacks.
    const bounds = scene.getBoundingClientRect()
    resize(bounds.width)
    visible = bounds.top < window.innerHeight && bounds.bottom > 0
    if (visible) sync()
  }

  return { start, pause, setTime, finishPreview, active }
}
