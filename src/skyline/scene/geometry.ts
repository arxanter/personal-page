// Fixed-width type grid. Each new layer replaces the glyph behind it.
export const width = 480,
  skyMargin = 16,
  height = 342 + skyMargin
// Shared by the sky gradient and the moving silhouettes above it.
export const skyOutline = 'M0 230V162C0 52 119 -11 240 -11S480 52 480 162V230Z'
export const cols = 144
export const dx = width / cols,
  dy = 4.6
// Landmark columns are shared by the skyline and its reflections.
export const landmarks = { sail: 17, collserola: 44, sagrada: 82, glories: 118 } as const
export const moonRadius = 24
export const shoreline = 283
// The far lane riders overlap the lowest row of windows.
export const beachTop = 212
export const birdTop = 44
export const birdHeight = 54
// Include moving lanterns above the surf and the glow at the edges of the windows.
export const waterTop = shoreline - 18
export const lightTop = 80
export const lightHeight = 215 - lightTop
export const birdStrip = { id: 'birds', top: birdTop, size: birdHeight } as const
export const layers = [
  { id: 'skyline', top: -skyMargin, size: height },
  { id: 'lights', top: lightTop, size: lightHeight },
  { id: 'movement', top: waterTop, size: height - skyMargin - waterTop },
  birdStrip,
  { id: 'beach', top: beachTop, size: shoreline - beachTop },
] as const
export function hash(n: number) {
  const f = Math.sin(n * 78.233 + 4.4) * 43758.5453
  return f - Math.floor(f)
}
export const cycleDivider = 228
export const laneWidth = 6
export const walkwayY = 240

// Court depth runs from the far sideline (-1) to the near one (1).
const halfWidth = 58.5
const depthX = 7,
  depthY = 9
export function project(x: number, z: number) {
  return [361 + depthX * z + x * (1 + 0.04 * z), 262 + depthY * z] as const
}
function corner(x: number, z: number) {
  const [u, v] = project(x, z)
  return Math.round(u) + ' ' + Math.round(v)
}
export const court = {
  stroke: '#cb915c',
  size: 0.95,
  d:
    'M' +
    corner(-halfWidth, -1) +
    'H' +
    Math.round(project(halfWidth, -1)[0]) +
    'L' +
    corner(halfWidth, 1) +
    'H' +
    Math.round(project(-halfWidth, 1)[0]) +
    'Z',
}
const [netX, netY] = project(0, -1)
export const netTransform = [1, depthY / depthX, 0, 1, netX, netY - 17] as const
