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
  | 'foothills'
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
  | 'palm'
  | 'bark'
  | 'sand'
  | 'foam'
export const washes = {
  stoneLight: '#f1d9b8',
  stoneShade: '#ce9970',
  glassLight: '#c5dfe6',
  glassShade: '#86afc5',
}
export const palmRim = { day: '#ebeae2', night: '#213851', width: 1.45 }
type Wash = keyof typeof washes
export interface Glyph {
  wash?: Wash
  distant?: boolean
  x: number
  y: number
  char: string
  tone: Tone
  window: boolean
}

export function architecture() {
  const cells = new Map<number, Glyph>()
  let wash: Wash | undefined
  let distant = true
  function put(col: number, row: number, char: string, tone: Tone = 'ink', window = false) {
    if (col < 0 || col >= cols || row < 0) return
    cells.set(row * cols + col, {
      x: (col + 0.5) * dx,
      y: row * dy,
      char,
      tone,
      window,
      wash,
      distant,
    })
  }
  function stamp(x: number, y: number, text: string, tone: Tone = 'ink') {
    for (const ch of text) {
      if (ch !== ' ') put(x, y, ch, tone)
      x++
    }
  }
  // Collserola. The foothills have a denser texture down to the rooftops.
  const crest = [
    34, 32, 28, 29, 26, 29, 27, 24, 27, 28, 32, 31, 33, 34, 32, 30, 32, 31, 30, 31, 27, 29, 29, 34,
    33, 32, 33, 30, 28, 29, 32, 31, 34, 36, 34, 32, 33,
  ]
  for (let x = 0; x < cols; x++) {
    const position = (x / cols) * (crest.length - 1)
    const i = Math.floor(position)
    const ridge = crest[i] + (crest[i + 1] - crest[i]) * (position - i)
    const top = Math.round(ridge + hash(x) - 0.5)
    const foothills = 34 + 2.4 * Math.sin(x * 0.24) + 1.2 * Math.cos(x * 0.43)
    for (let y = top; y < 48; y++) {
      const near = y >= foothills
      const dense = hash(y * cols + x) > (near ? 0.62 : 0.8)
      put(x, y, dense || y === top ? '+' : '·', near ? 'foothills' : 'haze')
    }
  }
  // Torre de Collserola. A slim aerial above the stepped observation decks.
  put(21, 17, '+', 'terra')
  for (let y = 18; y < 22; y++) put(21, y, y === 20 ? '+' : '|', 'block')
  stamp(20, 22, '_|_', 'block')
  stamp(19, 23, '[===]', 'terrace')
  stamp(19, 24, '|I:I|', 'block')
  stamp(20, 25, '[=]', 'terrace')
  // The rooftops occlude the bottom of the shaft.
  for (let y = 26; y < 42; y++) put(21, y, '|', 'terrace')

  distant = false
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

  // The leaves use the same type as the city, with tighter spacing along each frond.
  const palms: Glyph[] = []
  function palm(x: number, sand: number, height: number, lean: number) {
    const top = sand - height
    const scale = height / 62
    function mark(px: number, py: number, char: string, tone: Tone) {
      // The window layer sits above the palms. Keep the facade but switch off hidden lights.
      for (let row = Math.ceil((py - 3.8) / dy); row <= (py + 3.8) / dy; row++) {
        for (let col = Math.ceil((px - 2.8) / dx - 0.5); col <= (px + 2.8) / dx - 0.5; col++) {
          const behind = cells.get(row * cols + col)
          if (behind) behind.window = false
        }
      }
      palms.push({ x: px, y: py, char, tone, window: false })
    }
    for (let d = 2; d < height; d += 4) {
      const cx = x + lean * Math.sin(((d / height) * Math.PI) / 2)
      const tone = top + d < 233 ? 'bark' : 'shadow'
      mark(cx - 0.8, top + d, '|', tone)
      mark(cx + 0.8, top + d, '|', tone)
      if (d % 8 === 2) mark(cx, top + d, '-', tone)
    }
    for (let i = -2; i <= 2; i++) mark(x + lean + i * 3, sand - 1, i ? '_' : '=', 'sand')
    function frond(...marks: [number, number, string][]) {
      for (const dir of [-1, 1]) {
        const falling = dir > 0 ? '\\' : '/'
        const rising = dir > 0 ? '/' : '\\'
        for (const [u, v, char] of marks) {
          const leaf = char === '/' ? rising : char === '\\' ? falling : char
          const px = x + dir * u * scale
          const py = top + (v + (dir * u) / 12) * scale
          mark(px, py, leaf, 'palm')
          if (char === '=') mark(px + dir, py + 1.5 * scale, falling, 'palm')
          else if (char === '/' || char === '\\') mark(px + dir * 1.3 * scale, py, leaf, 'palm')
        }
      }
    }
    frond([1, -3, '|'], [2, -6, '/'], [3, -9, '/'], [5, -12, '/'], [8, -14, '-'])
    frond(
      [4, -3, '/'],
      [6, -5, '/'],
      [8, -7, '/'],
      [10, -8, '='],
      [13, -9, '='],
      [16, -9, '-'],
      [19, -8, '·'],
    )
    frond(
      [4, -1, '='],
      [7, -2, '='],
      [10, -3, '='],
      [13, -3, '='],
      [16, -2, '='],
      [19, 0, '\\'],
      [21, 3, '\\'],
    )
    frond([3, 1, '='], [6, 1, '='], [9, 2, '='], [12, 4, '\\'], [14, 7, '\\'], [15, 10, '|'])
    frond([2, 3, '\\'], [4, 5, '\\'], [6, 8, '\\'], [7, 11, '|'], [7, 14, '|'])
    mark(x, top, '#', 'palm')
  }
  palm(26, 257, 64, -5)
  palm(68, 252, 49, 5)
  palm(263, 255, 58, -5)
  palm(458, 257, 55, 5)
  // A sky glyph can straddle four cells. Skip it whole if any of them contains
  // a mountain, mast or building, keeping the type intact along the horizon.
  const occupied = new Uint8Array(cols * 49)
  for (const index of cells.keys()) {
    if (index < occupied.length) occupied[index] = 1
  }
  function skyOnly(draw: Letter): Letter {
    return (ch, x, y, color, opacity) => {
      const col = Math.max(0, Math.min(cols - 2, Math.floor(x / dx - 0.5)))
      const i = Math.floor(y / dy) * cols + col
      if (occupied[i] || occupied[i + 1] || occupied[i + cols] || occupied[i + cols + 1]) return
      draw(ch, x, y, color, opacity)
    }
  }
  return { city: Array.from(cells.values()), palms, skyOnly }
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
  foothills: '#9db1c1',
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
  palm: '#567d7f',
  bark: '#46647a',
  sand: '#cb9863',
  foam: '#9d8365',
}
export const nightInk: Record<Tone, string> = {
  haze: '#485f82',
  foothills: '#5d7697',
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
  palm: '#779ba5',
  bark: '#8faac0',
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
