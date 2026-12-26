import { STALLS } from '../numbers/content'
import { stallPicture } from '../numbers/pictures'
import type { Land, Place, Point } from './map'

/** The Street of a Hundred: a Jerusalem market along a hundred numbered stones, from left to right like a number line. x = east, z = south. */
export const STEP_LONG = 0.7
/** The middle of stone n, 1 to 100. */
export const stoneAt = (n: number): Point => [(n - 50.5) * STEP_LONG, 1.4]
/** The stone she stands on, or null beside the row. */
export const stoneNear = (x: number, z: number): number | null => { const n = Math.round(x / STEP_LONG + 50.5); return n >= 1 && n <= 100 && Math.abs(z - 1.4) < 0.55 ? n : null }
export const STALL_PLACES: Place[] = STALLS.map((s, i) => { const x = (i * 10 + 5.5 - 50.5) * STEP_LONG; return { id: s.id, node: `stall_${s.id}`, centre: [x, -2.6], stand: [x, -0.5], sign: [x, 4.35, -2.7], tint: s.tint, face: s.face, title: s.name, picture: stallPicture(s) } })
export const STREET: Land = { boxes: [], rounds: [], inside: (x, z) => Math.abs(x) < 38.4 && z > -1.75 && z < 3.7, grid: [-40, -4, 161, 20], start: [-36, 1] }
/** Back to the village of letters. */
export const HOME_GATE: Place = { id: 'letters', node: 'letters_gate', centre: [-37, -2.6], stand: [-37, -0.7], sign: [-37, 4.5, -2.4], tint: '#19b5a5', face: 'א ב' }
