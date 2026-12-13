import { architecture } from '../scene/architecture'
import { smooth, type Light } from '../scene/daylight'
import { width, type layers } from '../scene/geometry'
import { beachLayer } from './layers/beach'
import { birdLayer } from './layers/birds'
import { cityLayer } from './layers/city'
import { waterLayer } from './layers/water'
import { windowLayer } from './layers/windows'

export type Contexts = Record<(typeof layers)[number]['id'], CanvasRenderingContext2D>

export function panorama(contexts: Contexts) {
  const scene = architecture()
  const city = cityLayer(contexts.skyline, scene)
  const windows = windowLayer(contexts.lights, scene.city)
  const birds = birdLayer(contexts.birds)
  const beach = beachLayer(contexts.beach, scene.palms)
  const water = waterLayer(contexts.movement)
  let night = 0

  function paint(light: Light, preview: boolean, resized: boolean) {
    // At a fixed animation time only the sky and its reflection follow the slider
    // until the light changes at dawn or dusk.
    const actorsChanged = resized || night !== light.night
    night = light.night
    const detail = Math.min(4, Math.ceil(contexts.skyline.canvas.width / width))
    const strength = Math.max(0, Math.abs(night - 0.5) * 2 - 0.1) / 0.9
    city.paint(light, strength, preview)
    if (actorsChanged) {
      windows.prepare(detail)
      birds.prepare(night, detail)
      beach.prepare(detail, night)
    }
    // Fade the reflection while the crescent is behind the ridge.
    const moon = night > 0.5
    const reflection = moon ? strength * smooth((150 - light.moonY) / 55) : strength
    water.prepare(detail, night, moon ? light.moonX : light.sunX, reflection, preview)
    return actorsChanged
  }

  function animateFast(t: number, showSky: boolean, showBeach: boolean) {
    const flying = showSky && birds.draw(t, night)
    const active = showBeach && beach.draw(t, night)
    return flying || active
  }

  return {
    paint,
    releaseCity: city.release,
    illuminate: (t: number, refresh: boolean) => windows.draw(t, night, refresh),
    animate: (t: number) => water.draw(t, night),
    animateFast,
  }
}
