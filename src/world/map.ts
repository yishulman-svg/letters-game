/** The toy map in game coordinates: x = east, z = south. Matches blender/world.py and south.py, where y = -z. */
export type Point = [number, number]
export interface Place { id: string; node: string; /** centre of its colour */ centre: Point; /** where she stops */ stand: Point; /** floating letter */ sign: [number, number, number]; tint: string; /** lesson camera: how far to the side, to see past a building */ aside?: number; /** what its sign shows, when that is not the id */ face?: string; /** what is learned there, in words, and the same as a picture: then it has a wide sign */ title?: string; picture?: string }
export type Box = [number, number, number, number, number]
export type Round = [number, number, number, number]
/** What walking needs to know about a world. `grid`: west edge, north edge, columns and rows of half a step. */
export interface Land { boxes: Box[]; rounds: Round[]; inside(x: number, z: number): boolean; grid: [number, number, number, number]; /** a free point everything can be reached from */ start: Point }

export const PLACES: Place[] = [
  { id: 'ב', node: 'bet', centre: [-9, 7], stand: [-9, 8.8], sign: [-9, 4.1, 5.6], tint: '#ff5fa2' },
  { id: 'א', node: 'alef', centre: [12, 6.5], stand: [12, 9.4], sign: [12, 6.7, 5.4], tint: '#7c4dff' },
  { id: 'ל', node: 'lamed', centre: [3.5, -8], stand: [3.5, -5.8], sign: [3.5, 3.95, -9.2], tint: '#ff8a1f' },
  { id: 'ח', node: 'chet', centre: [-8, -9.5], stand: [-8, -6.1], sign: [-8, 3.85, -10.7], tint: '#12a594' },
  { id: 'ה', node: 'he', centre: [17, -1], stand: [15.4, -0.8], sign: [17.6, 5.6, -1], tint: '#3f7df5', aside: 1.1 },
  { id: 'נ', node: 'nun', centre: [20, 23], stand: [20, 26], sign: [20, 4.7, 22], tint: '#19a3dd' },
  { id: 'ק', node: 'kof', centre: [10, 23], stand: [10, 26], sign: [10, 3.9, 22], tint: '#ff5fa2' },
  { id: 'ש', node: 'migdal', centre: [-14.3, -11], stand: [-14.3, -8.6], sign: [-14.3, 4.5, -10.2], tint: '#7c4dff' },
  { id: 'ר', node: 'resh', centre: [0, 23], stand: [0, 26], sign: [0, 4.9, 22], tint: '#e8403f' },
  { id: 'מ', node: 'mem', centre: [-10, 23], stand: [-10, 26], sign: [-10, 4.9, 22], tint: '#ff8a1f' },
  { id: 'ת', node: 'tav', centre: [-20, 23], stand: [-20, 26], sign: [-20, 5.0, 22], tint: '#3fa35a' },
  { id: 'י', node: 'yod', centre: [-20, 39], stand: [-20, 42], sign: [-20, 4.8, 38], tint: '#7c4dff' },
  { id: 'כ', node: 'kaf', centre: [-10, 39], stand: [-10, 42], sign: [-10, 5.0, 38], tint: '#d9822b' },
  { id: 'ד', node: 'dalet', centre: [0, 39], stand: [0, 42], sign: [0, 4.0, 38], tint: '#3f7df5' },
  { id: 'ג', node: 'gimel', centre: [10, 39], stand: [10, 42], sign: [10, 4.6, 38], tint: '#12a594' },
  { id: 'ע', node: 'ayin', centre: [20, 39], stand: [20, 42], sign: [20, 4.4, 38], tint: '#5b6bd6' },
  { id: 'פ', node: 'windmill', centre: [-17, 0], stand: [-16.6, 2.7], sign: [-14.4, 4.2, 0], tint: '#ff8a1f' },
  { id: 'ו', node: 'vav', centre: [20, 55], stand: [20, 58], sign: [20, 4.4, 54], tint: '#e8407f' },
  { id: 'צ', node: 'tzadi', centre: [10, 55], stand: [10, 58], sign: [10, 4.2, 54], tint: '#3fa35a' },
  { id: 'ז', node: 'zayin', centre: [0, 55], stand: [0, 58], sign: [0, 4.0, 54], tint: '#c9812f' },
  { id: 'ט', node: 'tet', centre: [-10, 55], stand: [-10, 58], sign: [-10, 4.6, 55.8], tint: '#19b5a5' },
  { id: 'ס', node: 'samech', centre: [-20, 55], stand: [-20, 58], sign: [-20, 4.8, 55.8], tint: '#7c4dff' },
  { id: 'ץ', node: 'tzadi_sofit', centre: [0, 70], stand: [0, 73], sign: [0, 5.0, 69], tint: '#ff5fa2' },
]
export const KOTEL = { node: 'kotel', stand: [12, -16.6] as Point }
/** In the city wall: the way to the world of numbers. */
export const GATE: Place = { id: 'numbers', node: 'numbers_gate', centre: [-3, -10.4], stand: [-3, -9.3], sign: [-3, 3.75, -10.2], tint: '#7c4dff', face: '1 2 3' }
/** Everything south of here is loaded just after the game opens. */
export const SOUTH = 15
export const nextPlace = (done: string[]): Place | undefined => PLACES.find(p => !done.includes(p.id))
/** Where Gabi leads: first the grey places, and when all have their colour, the ones not yet played in her level. */
export const leadTo = (done: string[], played: (id: string) => boolean): Place | undefined => nextPlace(done) ?? PLACES.find(p => !played(p.id))
export const placeAt = (x: number, z: number): Place | undefined => PLACES.find(p => Math.hypot(x - p.stand[0], z - p.stand[1]) < 1.5)

/** Solid boxes [x0, z0, x1, z1, height]. */
export const BOXES: Box[] = [
  [-40, -50, 7.2, -11, 3.6], [7.2, -12.9, 9.9, -11, 3.6], [15.1, -12.9, 40, -11, 3.6], [17.8, -50, 40, -12.9, 5],
  [7.2, -50, 17.8, -18.3, 6], [14.6, -18.4, 14.8, -13.9, 1],
  [-17.2, -14.5, -11.4, -10.6, 3.8], [-8.9, -8.5, -7.1, -7.3, 0.8],
  [16.4, 20.6, 23.6, 23.7, 2.2], [-3.4, 20, 3.4, 24.1, 3.4], [-13.4, 20.2, -6.6, 23.6, 3.6], [-23.5, 20.6, -16.3, 23.8, 3], // נ ר מ ת
  [-23.4, 35.8, -16, 39.2, 3.6], [-13.6, 36.1, -6.4, 38.8, 3.5], [-3.6, 35, 3.6, 40, 2], [6.4, 36.5, 13.6, 38.9, 3], [16.6, 36, 23.6, 39.6, 2.8], // י כ ד ג ע
  [16.6, 52.6, 23.4, 55.8, 2.9], [6.6, 52, 13.4, 56, 2.4], [-3.8, 52.2, 3.8, 54.9, 2.4], [-13, 52.2, -7, 55.4, 4.2], [-23.6, 52, -16.4, 55.2, 3.8], [-2.8, 68.7, 2.8, 69.5, 3.3], // ו צ ז ט ס ץ
  [9, 3.9, 15, 7, 4.8], [17.5, -6, 20.6, 4, 4], [-10.4, 5.3, -7.6, 5.9, 2.6],
]
/** Her own corner, west of the balloon garden. She stands in front, the stools make a half circle behind. */
export const CORNER = { centre: [-15.5, 12.5] as Point, stand: [-15.5, 13.4] as Point }
export const CORNER_STOOLS: Point[] = [3, 4, 2, 5, 1, 6, 0, 7].map(i => { const a = Math.PI * (1.04 + i * 0.92 / 7); return [CORNER.centre[0] + Math.cos(a) * 2.55, CORNER.centre[1] + Math.sin(a) * 2.2] })
/** Round obstacles [x, z, radius, height]. */
export const ROUNDS: Round[] = [
  [-6.3, -2.3, 0.12, 0], [0.6, -6.1, 0.12, 0], [6.5, -2.3, 0.12, 0], // the poles of the lanterns
  ...CORNER_STOOLS.map(([x, z]) => [x, z, 0.42, 0] as [number, number, number, number]), [10, 22.1, 2.5, 2.2], ...([22, 38, 54].flatMap(z => [-15, 15].map(x => [x, z, 0.3, 0])) as [number, number, number, number][]), ...([28.4, 44.4, 60.4].flatMap(z => [-6.2, 6.2].map(x => [x, z, 0.1, 0])) as [number, number, number, number][]),
  [3.5, -9.2, 2.5, 3], [-17, -1, 1.8, 6.5], [15.4, -3.9, 0.7, 0.9], [8.1, 6.9, 0.15, 0],
  ...([[-4.6, 4.2], [4.4, 4.6], [-12, -4.6], [9.4, -4.2], [-14, 5], [-4.1, 9.2], [15.2, 2.7]] as Point[]).map(([x, z]) => [x, z, 0.3, 0] as [number, number, number, number]),
  ...([[-22, -10], [-18.6, -10.1], [7.6, -10.4], [18, -10.2], [21.5, -10], [-19.6, -1.8]] as Point[]).map(([x, z]) => [x, z, 0.45, 0] as [number, number, number, number]),
]
/** She may walk inside these: the old city's circle, the long gardens, and the round end. */
export const inPark = (x: number, z: number): boolean =>
  Math.hypot(x, z + 2) <= 23.5 || (Math.abs(x) < 23.8 && z >= -2 && z < 63) || Math.hypot(x, z - 66) < 12
export const VILLAGE: Land = { boxes: BOXES, rounds: ROUNDS, inside: inPark, grid: [-26, -28, 106, 214], start: [0, 0] }

const PADS: Point[] = [[-9, 8.6], [12, 9.4], [3.5, -6.6], [-8, -8.2], [15.5, -0.8], [-14.3, -8.9], [-16.4, 2.6], [0, 73], ...PLACES.filter(p => p.stand[1] > 20 && p.stand[1] < 70).map(p => p.stand)]
const ROADS: [Point, Point][] = [
  ...([[-9, 8.6], [12, 9.4], [3.5, -6.6], [-8, -8.2], [15.5, -0.8], [12.5, -12], [-15.5, 0.5], [0, 13.6]] as Point[]).map(p => [[0, 0], p] as [Point, Point]),
  [[-14.3, -8.7], [-8, -8.2]], [[0, 0], GATE.stand], [[-5.7, 13], [5.7, 13]], [[-5, 13], [-5, 73.7]], [[5, 13], [5, 73.7]], [[-20, 26], [20, 26]], [[-20, 42], [20, 42]], [[-20, 58], [20, 58]], [[-5.7, 73], [5.7, 73]],
]
const BARE = [[-26, -30, 26, -11.2], [8.4, 3.5, 15.6, 7.2], [-4.2, -11.2, -1.8, -8.6], [16.8, -6.5, 22, 4.5], [0.6, -11.8, 6.4, -6.4], [-19, -3, -15, 1.2],
  [16.3, 20.6, 23.7, 23.4], [7.2, 19.4, 12.8, 24.8], [-3.6, 19.8, 3.6, 24.3], [-13.5, 20, -6.5, 23.6], [-13.7, 35.8, -6.3, 40.2], [-3.4, 34.8, 3.4, 40.2], [6.3, 36.2, 13.7, 40], [16.3, 36, 23.7, 40.1],
  [16.6, 53, 23.4, 56], [6.5, 51.9, 13.5, 56.2], [-1.6, 52, 3.4, 54.8], [-13, 52.2, -7, 55.5], [-23.7, 51.6, -16.3, 56.2], [-2.8, 68.6, 2.8, 70.4]]
// Asked for some 200,000 blades of grass while the game opens, so everything that can be is worked out once.
const ROUND_BARE = [[0, 0, 3.35], [...CORNER.centre, 3.1], ...PADS.map(([a, b]) => [a, b, 1.85])].map(([a, b, r]) => [a, b, r * r]), WIDE = 0.95
const WAYS = ROADS.map(([[a, b], [c, d]]) => ({ a, b, u: c - a, v: d - b, long: (c - a) ** 2 + (d - b) ** 2, x0: Math.min(a, c) - WIDE, x1: Math.max(a, c) + WIDE, z0: Math.min(b, d) - WIDE, z1: Math.max(b, d) + WIDE }))
/** True where grass may grow: not on a road, a square or under a building. */
export function isMeadow(x: number, z: number): boolean {
  for (const [a, b, c, d] of BARE) if (x >= a && x <= c && z >= b && z <= d) return false
  for (const [a, b, r2] of ROUND_BARE) if ((x - a) ** 2 + (z - b) ** 2 <= r2) return false
  for (const w of WAYS) {
    if (x < w.x0 || x > w.x1 || z < w.z0 || z > w.z1) continue
    const t = Math.max(0, Math.min(1, ((x - w.a) * w.u + (z - w.b) * w.v) / w.long))
    if ((x - w.a - t * w.u) ** 2 + (z - w.b - t * w.v) ** 2 <= WIDE * WIDE) return false
  }
  return true
}
