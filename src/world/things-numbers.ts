import * as THREE from 'three'
import { flat, Kit, type V } from './kit'

/** Objects for the world of numbers. Each fits roughly in a ball of radius 1, and is easy to tell apart when many lie side by side. */
const lathe = (k: Kit, c: string, pts: [number, number][], p: V = [0, 0, 0], r: V = [0, 0, 0]) =>
  k.add(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(q => new THREE.Vector2(...q))).getPoints(36).map(v => new THREE.Vector2(Math.max(0, v.x), v.y)), 36), c, p, r)
const leaf = (k: Kit, p: V, r: V) => k.add(flat([[0, 0], [0.16, 0.12], [0.4, 0.14], [0.62, 0], [0.4, -0.14], [0.16, -0.12]], 0.03), 'leaf', p, r)
/** A crate with exactly ten, in two rows of five, so that the ten can be seen. */
const crate = (fruit: string) => (k: Kit) => {
  k.box('tan', [1.96, 0.5, 0.08], [0, -0.55, 0.5]); k.box('brown', [1.96, 0.07, 0.1], [0, -0.32, 0.51]); k.box('tan', [1.96, 0.95, 0.08], [0, -0.32, -0.5]); k.box('tan', [1.9, 0.08, 1], [0, -0.78, 0])
  for (const s of [-1, 1]) k.box('tan', [0.08, 0.62, 1], [s * 0.95, -0.5, 0])
  for (let i = 0; i < 10; i++) { const x = ((i % 5) - 2) * 0.36, back = i > 4; k.ball(fruit, 0.185, [x, back ? 0.24 : -0.14, back ? -0.24 : 0.2]); k.ball('leaf', 0.05, [x + 0.03, back ? 0.43 : 0.05, back ? -0.22 : 0.22], [1.3, 0.5, 1]) }
}
export const NUMBER_THINGS: Record<string, (k: Kit) => void> = {
  argaz_tapuach: crate('red'), argaz_tapuz: crate('orange'), argaz_limon: crate('yellow'),
  limon(k) { lathe(k, 'yellow', [[0, -0.92], [0.1, -0.86], [0.2, -0.72], [0.55, -0.45], [0.7, 0], [0.55, 0.45], [0.2, 0.72], [0.12, 0.84], [0, 0.88]], [0, -0.05, 0], [0, 0, -0.9]); k.tube('brown', [[0.6, 0.45, 0], [0.72, 0.6, 0]], 0.05); leaf(k, [0.66, 0.52, 0.03], [0, 0, 1.9]) },
  agas(k) { lathe(k, 'lime', [[0, -0.85], [0.3, -0.84], [0.62, -0.6], [0.68, -0.25], [0.5, 0.12], [0.34, 0.4], [0.26, 0.62], [0.12, 0.74], [0, 0.72]]); k.tube('brown', [[0, 0.68, 0], [0.04, 0.88, 0], [0.13, 1, 0]], 0.045); leaf(k, [0.04, 0.8, 0], [0, 0, 0.35]); k.ball('blush', 0.3, [-0.34, -0.3, 0.42], [0.8, 1, 0.35], [0, -0.6, 0]) },
  ugiya(k) { k.cyl('bake', 0.82, 0.86, 0.3, [0, 0, 0], [Math.PI / 2, 0, 0], 40); k.ball('bake', 0.82, [0, 0, 0.12], [1, 1, 0.2]); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.14 + i * 0.055; k.ball('brown', 0.1, [Math.cos(a) * r, Math.sin(a) * r, 0.28 - r * 0.08], [1, 1, 0.5]) } },
  perach(k) { k.tube('green', [[0, -1, 0], [0.05, -0.5, 0], [0, 0.1, 0]], 0.05); leaf(k, [0.03, -0.6, 0.02], [0, 0, 0.6]); leaf(k, [0, -0.45, 0.02], [0, 0, 2.5]); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; k.ball('pink', 0.3, [Math.cos(a) * 0.36, 0.38 + Math.sin(a) * 0.36, 0], [1, 0.72, 0.35], [0, 0, a]) } k.ball('yellow', 0.24, [0, 0.38, 0.08], [1, 1, 0.6]) },
  yona(k) { // a white dove, from the side
    k.ball('white', 0.56, [-0.05, -0.12, 0], [1.25, 0.86, 0.8], [0, 0, 0.18]); k.ball('white', 0.33, [0.52, 0.42, 0]); k.ball('white', 0.34, [0.36, 0.12, 0], [1, 1.1, 0.9]); k.add(new THREE.ConeGeometry(0.09, 0.24, 14), 'orange', [0.9, 0.38, 0], [0, 0, -1.65])
    for (const s of [-1, 1]) { k.ball('black', 0.05, [0.66, 0.49, s * 0.25]); k.ball('dove', 0.46, [-0.16, -0.02, s * 0.36], [1.15, 0.66, 0.26], [0, 0, 0.35]); for (const x of [-0.08, 0.16]) k.cyl('orange', 0.025, 0.025, 0.24, [x, -0.68, s * 0.14]) }
    for (const a of [-0.22, 0, 0.22]) k.ball('dove', 0.3, [-0.86, -0.16 + a * 0.5, 0], [1.25, 0.3, 0.5], [0, 0, a - 0.1])
  },
}
