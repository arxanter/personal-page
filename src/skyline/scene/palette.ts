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
export type Wash = keyof typeof washes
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
