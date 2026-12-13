const madrid = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

export function barcelonaTime(date: Date) {
  const parts: Record<string, number> = {}
  for (const { type, value } of madrid.formatToParts(date)) {
    if (type !== 'literal') parts[type] = Number(value)
  }
  const { year, month, day, hour, minute } = parts
  const minutes = hour * 60 + minute
  const midnight = Date.UTC(year, month - 1, day)
  const dayIndex = (midnight - Date.UTC(year, 0, 1)) / 86400000
  const yearDays = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000
  // Noon is unambiguous even on the two days the clocks change.
  const utcNoon = midnight + 12 * 3600000
  const localHour = madrid.formatToParts(utcNoon).find((p) => p.type === 'hour')!
  const offset = (Number(localHour.value) - 12) * 60
  return { minutes, ...sunTimes(dayIndex, yearDays, offset) }
}

// NOAA solar approximation evaluated at noon for Barcelona.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function sunTimes(dayIndex: number, yearDays: number, offset: number) {
  const { PI, sin, cos, acos } = Math
  const rad = PI / 180
  const lat = 41.39 * rad
  const g = (2 * PI * dayIndex) / yearDays
  const equation =
    229.18 *
    (0.000075 +
      0.001868 * cos(g) -
      0.032077 * sin(g) -
      0.014615 * cos(2 * g) -
      0.040849 * sin(2 * g))
  const decl =
    0.006918 -
    0.399912 * cos(g) +
    0.070257 * sin(g) -
    0.006758 * cos(2 * g) +
    0.000907 * sin(2 * g) -
    0.002697 * cos(3 * g) +
    0.00148 * sin(3 * g)
  const halfDay =
    (4 * acos((cos(90.833 * rad) - sin(lat) * sin(decl)) / (cos(lat) * cos(decl)))) / rad
  const noon = 720 + offset - 4 * 2.17 - equation
  return { sunrise: noon - halfDay, sunset: noon + halfDay }
}

export function timeLabel(minutes: number) {
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

export function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

export function lightAt(minutes: number, { sunrise, sunset }: { sunrise: number; sunset: number }) {
  const lightMinutes = sunset - sunrise
  const distance = Math.min(minutes - sunrise, sunset - minutes)
  const night = 1 - smooth((distance + 50) / 85)
  const dusk = 1 - smooth((Math.abs(distance) - 10) / 92)
  const day = Math.min(1, Math.max(0, (minutes - sunrise) / lightMinutes))
  const afterSunset = minutes - (day < 0.5 ? sunset - 1440 : sunset)
  const lunar = Math.max(0, Math.min(1, afterSunset / (1440 - lightMinutes)))
  // Rise quickly past the hills, then flatten the arc under the top of the sky.
  const fromNoon = 2 * day - 1
  const sunX = 86 + 284 * day
  const sunY = 41 + 45 * fromNoon ** 2 + 60 * fromNoon ** 4
  // Rise behind the ridge, cross high above the aerial, then sink behind the hills.
  const moonX = 189 - 87 * smooth((lunar - 0.16) / 0.68)
  const moonY = 36 + 133 * (1 - Math.sin(Math.PI * lunar)) ** 1.15
  return { night, dusk, sunX, sunY, moonX, moonY }
}
export type Light = ReturnType<typeof lightAt>
