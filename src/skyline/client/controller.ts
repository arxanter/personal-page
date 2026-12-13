import { barcelonaTime, timeLabel } from '../scene/daylight'
import { layers } from '../scene/geometry'
import type { Contexts } from './panorama'
import { createPlayback } from './playback'
import { setupViewer } from './viewer'

export function mountSkyline(figure: HTMLElement) {
  const scene = figure.querySelector<HTMLElement>('#scene')!
  const play = figure.querySelector<HTMLButtonElement>('#play')!
  const live = figure.querySelector<HTMLButtonElement>('#live')!
  const slider = figure.querySelector<HTMLInputElement>('#hour')!
  const caption = figure.querySelector<HTMLOutputElement>('#local-time')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const contexts = {} as Contexts
  for (const { id } of layers) {
    const context = figure.querySelector<HTMLCanvasElement>('#' + id)!.getContext('2d')
    if (!context) return
    contexts[id] = context
  }

  setupViewer(scene, reduced)
  let paused = reduced.matches,
    manual = false
  let time: ReturnType<typeof barcelonaTime>
  let clockTimer: number | undefined
  let pointer: number | undefined

  const playback = createPlayback(scene, contexts, (active) => {
    if (active) localClock()
    else {
      window.clearTimeout(clockTimer)
      finishPreview()
    }
  })
  function localClock() {
    window.clearTimeout(clockTimer)
    if (!playback.active()) return
    const now = new Date()
    time = barcelonaTime(now)
    if (!manual) slider.value = String(time.minutes)
    const dawn = (time.sunrise / 1440) * 100
    const evening = (time.sunset / 1440) * 100
    slider.style.setProperty(
      '--track',
      `linear-gradient(to right, var(--twilight) ${dawn - 7}%, #df764a ${dawn}%, #efb460 52%, #df764a ${evening}%, var(--twilight) ${evening + 7}%)`,
    )
    if (!manual) clockTimer = window.setTimeout(localClock, 60000 - (now.getTime() % 60000) + 10)
    updateTime()
  }

  function updateTime() {
    const label = timeLabel(slider.valueAsNumber)
    caption.value = label
    slider.setAttribute('aria-valuetext', label)
    live.disabled = !manual

    playback.setTime(slider.valueAsNumber, time, pointer !== undefined)
  }
  function pause(value: boolean) {
    paused = value
    playback.pause(value)
    play.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation')
    play
      .querySelector('path')!
      .setAttribute('d', paused ? 'M4 2L14 8 4 14Z' : 'M4 3h3v10H4zm5 0h3v10H9z')
  }
  function finishPreview() {
    pointer = undefined
    playback.finishPreview()
  }
  slider.onpointerdown = (event) => {
    if (event.isPrimary && event.button === 0) pointer = event.pointerId
  }
  function release(event: PointerEvent) {
    if (event.pointerId === pointer) finishPreview()
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  // WebKit can blur the range itself between pointerdown and the first input.
  window.addEventListener('blur', finishPreview)
  slider.oninput = () => {
    window.clearTimeout(clockTimer)
    manual = true
    updateTime()
  }
  live.onclick = () => {
    manual = false
    slider.focus({ preventScroll: true })
    localClock()
  }
  play.onclick = () => pause(!paused)
  reduced.onchange = () => pause(reduced.matches)
  pause(paused)
  for (const element of [...Object.values(contexts).map((c) => c.canvas), play, slider, live])
    element.hidden = false
  playback.start()
  scene.querySelector('#still')?.remove()
}
