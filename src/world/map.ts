/** The toy map in game coordinates: x = east, z = south. Matches blender/world.py, where y = -z. */
export type Point = [number, number]
export interface Place { id: string; node: string; /** centre of its colour */ centre: Point; /** where she stops */ stand: Point; /** floating letter */ sign: [number, number, number]; tint: string; /** lesson camera: how far to the side, to see past a building */ aside?: number }

export const PLACES: Place[] = [
  { id: 'ב', node: 'bet', centre: [-9, 7], stand: [-9, 8.8], sign: [-9, 4.1, 5.6], tint: '#ff5fa2' },
  { id: 'א', node: 'alef', centre: [12, 6.5], stand: [12, 9.4], sign: [12, 6.7, 5.4], tint: '#7c4dff' },
  { id: 'ל', node: 'lamed', centre: [3.5, -8], stand: [3.5, -5.8], sign: [3.5, 4.9, -9.4], tint: '#ff8a1f' },
  { id: 'ח', node: 'chet', centre: [-8, -9.5], stand: [-8, -6.1], sign: [-8, 4.75, -10.9], tint: '#12a594' },
  { id: 'ה', node: 'he', centre: [17, -1], stand: [15.4, -0.8], sign: [17.6, 5.6, -1], tint: '#3f7df5', aside: 1.1 },
]
export const KOTEL = { node: 'kotel', stand: [12, -16.6] as Point }
export const nextPlace = (done: string[]): Place | undefined => PLACES.find(p => !done.includes(p.id))
export const placeAt = (x: number, z: number): Place | undefined => PLACES.find(p => Math.hypot(x - p.stand[0], z - p.stand[1]) < 1.5)

/** Solid boxes [x0, z0, x1, z1, height]. */
export const BOXES: [number, number, number, number, number][] = [
  [-40, -50, 7.2, -11, 3.6], [7.2, -12.9, 9.9, -11, 3.6], [15.1, -12.9, 40, -11, 3.6], [17.8, -50, 40, -12.9, 5],
  [7.2, -50, 17.8, -18.3, 6], [14.6, -18.4, 14.8, -13.9, 1],
  [-17.2, -14.5, -11.4, -10.6, 3.8], [-8.9, -8.5, -7.1, -7.3, 0.8],
  [9, 3.9, 15, 7, 4.8], [17.5, -6, 20.6, 4, 4], [-10.4, 5.3, -7.6, 5.9, 2.6],
]
/** Round obstacles [x, z, radius, height]. */
export const ROUNDS: [number, number, number, number][] = [
  [3.5, -9.2, 2.5, 3], [-17, -1, 1.8, 6.5], [15.4, -3.9, 0.7, 0.9], [8.1, 6.9, 0.15, 0],
  ...([[-4.6, 4.2], [4.4, 4.6], [-12, -4.6], [9.4, -4.2], [-14, 5], [-4.1, 9.2], [15.2, 2.7]] as Point[]).map(([x, z]) => [x, z, 0.3, 0] as [number, number, number, number]),
  ...([[-22, -10], [-18.6, -10.1], [7.6, -10.4], [18, -10.2], [21.5, -10], [-19.6, -1.8]] as Point[]).map(([x, z]) => [x, z, 0.45, 0] as [number, number, number, number]),
]
/** She may walk inside this circle. */
export const EDGE = { x: 0, z: -2, r: 23.5 }

const PADS: Point[] = [[-9, 8.6], [12, 9.4], [3.5, -6.6], [-8, -8.2], [15.5, -0.8]]
const ROADS: Point[] = [...PADS, [12.5, -12], [-15.5, 0.5]]
const BARE = [[-26, -30, 26, -11.2], [8.4, 3.5, 15.6, 7.2], [16.8, -6.5, 22, 4.5], [0.6, -11.8, 6.4, -6.4], [-19, -3, -15, 1.2]]
export const isMeadow = (x: number, z: number): boolean =>
  Math.hypot(x, z) > 3.35 && PADS.every(([a, b]) => Math.hypot(x - a, z - b) > 1.85) &&
  BARE.every(([a, b, c, d]) => x < a || x > c || z < b || z > d) &&
  ROADS.every(([a, b]) => { const t = Math.max(0, Math.min(1, (x * a + z * b) / (a * a + b * b))); return Math.hypot(x - t * a, z - t * b) > 0.95 })
