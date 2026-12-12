// Fixed-width type grid. Each new layer replaces the glyph behind it.
export const width = 480,
  skyMargin = 16,
  height = 342 + skyMargin
const cols = 144
export const dx = width / cols,
  dy = 4.6
export const shoreline = 283
export const beachTop = 215
export const birdTop = 44
export const birdHeight = 54
// Include moving lanterns above the surf and the glow at the edges of the windows.
export const waterTop = shoreline - 18
export const lightTop = 80
export const layers = [
  { id: 'skyline', top: -skyMargin, size: height },
  { id: 'lights', top: lightTop, size: beachTop - lightTop },
  { id: 'movement', top: waterTop, size: height - skyMargin - waterTop },
  { id: 'birds', top: birdTop, size: birdHeight },
  { id: 'beach', top: beachTop, size: shoreline - beachTop },
] as const
export function hash(n: number) {
  const f = Math.sin(n * 78.233 + 4.4) * 43758.5453
  return f - Math.floor(f)
}
export type Tone =
  | 'haze'
  | 'ridge'
  | 'far'
  | 'block'
  | 'terrace'
  | 'sandstone'
  | 'stone'
  | 'shadow'
  | 'ink'
  | 'glint'
  | 'glass'
  | 'terra'
  | 'sand'
  | 'foam'
export const washes = {
  stoneLight: '#f1d9b8',
  stoneShade: '#ce9970',
  glassLight: '#c5dfe6',
  glassShade: '#86afc5',
}
type Wash = keyof typeof washes
export interface Glyph {
  wash?: Wash
  x: number
  y: number
  char: string
  tone: Tone
  window: boolean
}

export function architecture() {
  const cells = new Map<number, Glyph>()
  let wash: Wash | undefined
  function put(col: number, row: number, char: string, tone: Tone = 'ink', window = false) {
    if (col < 0 || col >= cols || row < 0) return
    cells.set(row * cols + col, { x: (col + 0.5) * dx, y: row * dy, char, tone, window, wash })
  }
  function stamp(x: number, y: number, text: string, tone: Tone = 'ink') {
    for (const ch of text) {
      if (ch !== ' ') put(x, y, ch, tone)
      x++
    }
  }
  // Collserola ridge and the communications tower.
  for (let x = 0; x < cols; x++) {
    const ridge = 38 - 10 * Math.exp(-(((x - 24) / 19) ** 2)) - 5 * Math.sin(x * 0.082) ** 2
    for (let y = Math.round(ridge + hash(x) * 1.8); y < 48; y++) {
      put(x, y, hash(y * cols + x) > 0.65 ? '+' : '·', y > ridge + 4 ? 'ridge' : 'haze')
    }
  }
  for (let y = 17; y < 39; y++) put(21, y, '|', y < 23 ? 'stone' : 'shadow')
  stamp(19, 23, '[===]', 'stone')
  stamp(19, 24, '[###]', 'shadow')
  stamp(20, 25, '[=]', 'stone')
  put(21, 16, '+', 'terra')
  for (let k = 0; k < 8; k++) {
    put(20 - Math.floor(k / 2), 26 + k, '/', 'ridge')
    put(22 + Math.floor(k / 2), 26 + k, '\\', 'ridge')
  }
  function district(
    from: number,
    to: number,
    base: number,
    min: number,
    span: number,
    back: boolean,
  ) {
    for (let x = from; x < to;) {
      const size = 3 + Math.floor(hash(x + base) * 5)
      const roof = base - min - Math.floor(hash(2 * x + base) * span)
      if (hash(x * 5) > 0.5) put(x + 1, roof - 1, 'i', back ? 'ridge' : 'stone')
      for (let j = 0; j < size && x + j < to; j++) {
        for (let y = roof; y <= base; y++) {
          const edge = j === size - 1
          const pane = !edge && j % 2 === 1 && y % 2 === 0 && y !== roof
          const color = back ? 'far' : edge || pane ? 'terrace' : 'block'
          put(
            x + j,
            y,
            y === roof ? '=' : edge ? '|' : pane ? '▪' : j % 2 ? ':' : back ? '·' : 'I',
            color,
            pane && !back,
          )
        }
      }
      x += size
    }
  }
  district(0, 144, 47, 6, 5, true)

  // Sagrada Família. Six tapering bell towers, central lantern and a stepped façade.
  const center = 54
  function spire(x: number, top: number, main: boolean, back: boolean) {
    wash = undefined
    const dark = back ? 'stone' : 'ink'
    const lit = back ? 'stone' : 'shadow'
    const start = top + 4
    if (main) {
      stamp(x, top, '|')
      stamp(x - 1, top + 1, '+#+')
      put(x, top + 2, '#')
      stamp(x - 1, top + 3, '/M\\', 'shadow')
    } else {
      put(x, top, '*', back ? 'stone' : 'terra')
      stamp(x - 1, top + 1, '(O)', back ? 'ridge' : 'terra')
      put(x, top + 2, '#', dark)
      stamp(x - 1, top + 3, '/M\\', dark)
    }
    for (let y = start; y <= 45; y++) {
      const v = (y - start) / (45 - start)
      const half = Math.floor(1.06 + Math.sqrt(v) * (main ? 3.5 : 1.9))
      for (let j = -half; j <= half; j++) {
        const edge = Math.abs(j) === half
        const pane = j % 2 === 0 && v > 0.25 && y % 3 !== 0
        const ch = edge ? (j < 0 ? '/' : '\\') : pane ? 'o' : y % 4 === 0 ? '=' : '#'
        wash = j > 0 ? 'stoneShade' : 'stoneLight'
        put(x + j, y, ch, pane ? lit : j < 0 && !edge ? 'shadow' : dark, pane && !back)
      }
    }
  }
  spire(center, 7, true, false)
  for (const sign of [-1, 1]) {
    spire(center + sign * 5, 15, false, true)
    spire(center + sign * 10, 19, false, false)
    spire(center + sign * 17, 23, false, false)
  }
  for (let y = 29; y <= 47; y++) {
    const half = Math.min(19, Math.floor((y - 29) * 1.19))
    for (let j = -half; j <= half; j++) {
      const edge = Math.abs(j) === half
      const rib = Math.abs(j) % 5 === 0
      wash = j > 0 ? 'stoneShade' : 'stoneLight'
      put(
        center + j,
        y,
        edge ? (j < 0 ? '/' : '\\') : rib ? 'H' : (y + j) % 3 ? '#' : ':',
        edge || rib ? 'ink' : j < 0 ? 'stone' : 'shadow',
      )
    }
  }
  wash = 'stoneLight'
  stamp(53, 34, '/O\\', 'terra')
  stamp(52, 35, '(o#o)', 'stone')
  stamp(53, 36, '\\O/', 'terra')
  for (const x of [44, 51, 58]) {
    stamp(x + 1, 40, '/M\\', 'stone')
    stamp(x, 41, '/###\\')
    for (let y = 42; y <= 46; y++) stamp(x, y, 'H|||H')
    stamp(x, 42, 'H/M\\H', 'sandstone')
  }

  // Torre Glòries. Rounded crown, asymmetric strips of glazing and a shaded side.
  for (let y = 16; y <= 46; y++) {
    const v = (y - 16) / 30
    const radius = 8.15 * Math.sqrt(1 - (1 - v) ** 4)
    for (let j = -Math.round(radius); j <= Math.round(radius); j++) {
      const u = j / (radius || 1)
      const edge = Math.abs(u) > 0.86
      const pane = !edge && hash(y * 37 + j) > 0.72
      const tone = edge
        ? 'ink'
        : u > 0.32
          ? 'shadow'
          : u < -0.61
            ? 'stone'
            : u < -0.15
              ? 'glint'
              : 'glass'
      const ch = edge ? '#' : pane ? '▪' : y % 3 === 0 ? '=' : j % 2 ? ':' : 'H'
      wash = u > 0.3 ? 'glassShade' : 'glassLight'
      put(102 + j, y, ch, pane && y > 25 && y < 42 && hash(y + j) > 0.37 ? 'terra' : tone, pane)
    }
  }

  // Sail-shaped hotel and low blocks along the waterfront.
  for (let y = 29; y <= 47; y++) {
    const left = 132 - Math.floor(15 * Math.sqrt((y - 29) / 18))
    const right = 134 + Math.floor((y - 29) * 0.21)
    for (let x = left; x <= right; x++) {
      wash = x >= right - 2 ? 'glassShade' : 'glassLight'
      put(
        x,
        y,
        x === left ? '/' : x === right ? '|' : y % 2 ? '=' : '+',
        x === left || x >= right - 2 ? 'ink' : 'glass',
        x < right - 2 && y % 3 === 0 && x % 3 === 0,
      )
    }
  }
  wash = undefined
  district(0, 35, 48, 3, 7, false)
  district(73, 95, 48, 5, 6, false)
  district(111, 118, 48, 3, 6, false)
  district(137, 144, 48, 3, 5, false)
  district(0, 144, 47, 1, 2, false)
  for (let x = 0; x < cols; x++) {
    put(x, 48, '=', 'ink')
    for (let y = 54; y <= 61; y++) {
      const noise = hash(x + y * cols)
      if (noise > (x > 87 && y < 60 ? 0.82 : 0.64)) put(x, y, noise > 0.92 ? '-' : '·', 'sand')
    }
    put(x, 61, x % 4 ? '~' : '=', 'foam')
  }

  function palm(x: number, y: number) {
    for (let row = y; row < 54; row++) put(x + Math.floor((row - y) / 6), row, '|')
    stamp(x - 3, y - 2, '_\\ | /_')
    stamp(x - 4, y - 1, '_\\\\|#|//_')
    stamp(x - 4, y, '/--/#\\--\\')
    stamp(x - 3, y + 1, '/ / | \\')
    stamp(x - 1, 54, '_||_', 'shadow')
  }
  palm(14, 42)
  palm(27, 46)
  palm(84, 44)
  palm(130, 43)
  return Array.from(cells.values())
}

// Day and night inks for paths shared with the static SVG.
export const promenade = [
  { d: 'M0 228H480', size: 12, day: '#b5ced0', night: '#456783' },
  { d: 'M0 240H480', size: 12, day: '#eee4d3', night: '#a8b8c5' },
  { d: 'M0 234H480M0 246H480', size: 0.95, day: '#b69f83', night: '#758da3' },
  {
    d: 'M0 240H480' + Array.from({ length: 24 }, (_, i) => 'M' + 20 * i + ' 234v6m10 0v6').join(''),
    size: 0.48,
    day: '#c8b698',
    night: '#8b9fad',
  },
  { d: 'M0 233H480', size: 0.8, day: '#fcfaf5', night: '#cbdee0' },
  { d: 'M0 227.8H480', size: 0.9, day: '#fdfbf4', night: '#92b6c4', dash: [7, 7] },
]
export const bikeMarks = [153, 315]
export const bikeSymbol =
  'M-5 1a2 2 0 1 0 4 0a2 2 0 1 0-4 0M1 1a2 2 0 1 0 4 0a2 2 0 1 0-4 0M-3 1H0L1.8-2H-1.6L-3 1M-2.2-3L0 1M3 1L1.5-3H3'

// Small fixed props shared by the SVG fallback and the static canvas layer.
export const equipment = [
  // Staggered bars and a stationary bike with its flywheel below the handlebars.
  { stroke: '#47617b', size: 1.55, d: 'M106 260V249H114V244H126V260M114 249V260' },
  { stroke: '#c94a25', size: 1.7, d: 'M115 244H125M107 249H113' },
  {
    stroke: '#47617b',
    size: 1.3,
    d: 'M137 260H151M140 260L143 256L140 252M138 252H142M143 256L148 254L150 250H147M149 260L148 254M148 255a2 2 0 1 0 .01 0',
  },
  // Court lines, receding net and the contrasting top tape.
  { stroke: '#cb915c', size: 0.95, d: 'M298 253H410L429 271H307Z' },
  {
    stroke: '#53748b',
    size: 0.76,
    d: 'M354 239L368 257M354 242L368 260M357 240V246M360 244V250M363 248V254M366 252V258',
  },
  { stroke: '#244968', size: 1.5, d: 'M354 253V234M368 271V252' },
  { stroke: '#cf4a20', size: 1.55, d: 'M354 236L368 254' },
]

export const dayInk: Record<Tone, string> = {
  haze: '#c1ced1',
  ridge: '#9db1c1',
  far: '#a8b7c1',
  block: '#718ba0',
  terrace: '#4b6884',
  sandstone: '#b56537',
  stone: '#436586',
  shadow: '#29486b',
  ink: '#102e52',
  glass: '#346c86',
  glint: '#9db1c1',
  terra: '#d74b20',
  sand: '#cb9863',
  foam: '#9d8365',
}
export const nightInk: Record<Tone, string> = {
  haze: '#48597a',
  ridge: '#334561',
  far: '#667999',
  block: '#6483a9',
  terrace: '#9ab4d4',
  sandstone: '#d1b893',
  stone: '#7193ba',
  shadow: '#4f719b',
  ink: '#b0c9de',
  glass: '#61b1c2',
  glint: '#42739a',
  terra: '#ff9671',
  sand: '#d99363',
  foam: '#677996',
}
export type Letter = (ch: string, x: number, y: number, color: string, opacity?: number) => void

// Negative space on the upper right turns the same disk into a crescent.
export function disk(letter: Letter, x: number, y: number, r: number, color: string, moon = false) {
  for (let dy = -r; dy <= r; dy += 4.5) {
    for (let dx = -r; dx <= r; dx += 3.25) {
      if (dx * dx + dy * dy > r * r) continue
      if (moon && (dx - r * 0.39) ** 2 + (dy + r * 0.26) ** 2 < (r * 0.92) ** 2) continue
      letter(dy < r * 0.08 ? '@' : dy < r * 0.44 ? '=' : '+', x + dx, y + dy, color)
    }
  }
}

export const waveRows = 14
export const waveStep = 3.9
export function waves(
  letter: Letter,
  ink: string,
  accent: string,
  reflection: number,
  strength = 1,
) {
  for (let k = 0; k < waveRows; k++) {
    const edge = k ** 1.5 * 1.52 + 12 * hash(k)
    for (let n = 0; n < 144; n++) {
      const x = n * dx + dx * 0.5
      if (x < edge || x > width - edge) continue
      const value = Math.sin(x * 0.115 + k * 12) + 0.55 * Math.cos(x * 0.047 + k * 0.61)
      if (value < -0.65 + k * 0.078) continue
      const bright = Math.abs(x - reflection) < 9 + hash(k) * 25
      const tower = Math.abs(x - 183) < 35 || Math.abs(x - 340) < 23 || Math.abs(x - 422) < 19
      const ch = value > 0.7 ? '=' : value > 0.16 ? '~' : '-'
      const fade = 1 - k * 0.047
      letter(ch, x, shoreline + 3 + k * waveStep, ink, (tower ? 0.76 : 0.53) * fade)
      if (bright && strength > 0)
        letter(ch, x, shoreline + 3 + k * waveStep, accent, strength * fade)
    }
  }
}
