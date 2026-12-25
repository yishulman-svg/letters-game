import * as THREE from 'three'
import { craft, ease } from '../activities/craft'
import { Builder } from '../world/gate'
import type { Point } from '../world/map'
import type { Tale } from './content'
import { crateOf, BLUE, RED } from './lay'

type Tools = Pick<ReturnType<typeof craft>, 'add' | 'every' | 'wait' | 'say' | 'move' | 'thing'> & { chime(n: number): void; signal: AbortSignal; /** where she stands */ at: Point }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** The small story at the start of a visit happens beside her, with the real number of things. */
export async function tell(tale: Tale, stall: string, { add, every, wait, say, move, thing, chime, signal, at: [sx, sz] }: Tools): Promise<void> {
  const { a, b, kind } = tale.task, what = tale.thing
  const hop = (o: THREE.Object3D, to: THREE.Vector3, ms = 620, turn = 5) => { const from = o.position.clone(), r = o.rotation.z; return move(ms, k => { o.position.lerpVectors(from, to, ease(k)); o.position.y += Math.sin(k * Math.PI) * 0.7; o.rotation.z = r + (1 - k) * turn * (k ? 1 : 0) }) }
  const build = (f: (k: Builder) => void, x: number, z: number) => { const k = new Builder(); f(k); const g = k.bake('tale', { always: true }); g.traverse(o => { if ((o as THREE.Mesh).isMesh) o.userData.own = true }); g.position.set(sx + x, 0, sz + z); return add(g) }
  /** Things come rolling one after another into a basket. */
  const pour = async (n: number, to: THREE.Vector3, side: number, quick = 1) => { for (let i = 0; i < n; i++) { if (signal.aborted) return; const o = thing(what, 0.2, side * 2.6, 0.2, 1.7); chime(Math.min(5, i)); await hop(o, to.clone().add(V(((i % 3) - 1) * 0.2, Math.floor(i / 3) * 0.16, ((i % 2) - 0.5) * 0.2)), 620 * quick) } }
  const basket = (x: number, colour?: string) => { const s = thing('sal', 0.62, x, 0.46, 0.75); s.rotation.y = 0.3; if (colour) { const band = add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 10, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.7 }))); band.userData.own = true; band.position.set(sx + x, 0.36, sz + 0.75) } return V(sx + x, 0.62, sz + 0.75) }
  const run = (f: () => Promise<unknown>) => void f().catch(() => {})
  const crates = async (n: number, x0: number, y: number, z: number, gap = 0.62, size = 0.29) => { const out: THREE.Object3D[] = []; for (let i = 0; i < n; i++) { if (signal.aborted) break; const o = thing(crateOf(what), size, x0 + i * gap - 1.4, y + 1.4, z); chime(i); out.push(o); await hop(o, V(sx + x0 + i * gap, y, sz + z), 480, 0) } return out }

  if (stall === 'scales') {
    const Z = 1.05, H = 1.22, R = 1.25
    build(k => { k.cyl('gold', 0.34, 0.42, 0.1, [0, 0.05, 0]); k.cyl('gold', 0.05, 0.07, H, [0, H / 2, 0]); k.ball('gold', 0.11, [0, H + 0.05, 0]) }, 0, Z)
    const beam = build(k => k.box('gold', [R * 2 + 0.1, 0.08, 0.08], [0, 0, 0]), 0, Z); beam.position.y = H
    const pans = [-1, 1].map(s => build(k => { k.cyl('gold', 0.56, 0.36, 0.12, [0, 0, 0], [0, 0, 0], 28); for (const t of [-1, 1]) k.tube('gold', [[t * 0.5, 0.04, 0], [0, 0.74, 0]], 0.016) }, s * R, Z)), on = [0, 0]; let tilt = 0
    every(dt => { tilt += (Math.max(-0.24, Math.min(0.24, (on[0] - on[1]) * 0.06)) - tilt) * Math.min(1, dt * 3); beam.rotation.z = tilt; pans.forEach((p, i) => { const s = i ? 1 : -1; p.position.set(sx + s * R * Math.cos(tilt), H - 0.76 + s * R * Math.sin(tilt), sz + Z) }) })
    run(async () => { for (const [i, n] of [a, b].entries()) for (let j = 0; j < n; j++) { if (signal.aborted) return; const o = thing(what, 0.14, 0, 0, 0); pans[i].add(o); o.position.set(i ? 1.2 : -1.2, 1.1, 0.4); const to = V(((j % 4) - 1.5) * 0.23, 0.16 + Math.floor(j / 8) * 0.2, j % 8 < 4 ? 0.15 : -0.12); chime(Math.min(5, j)); await hop(o, to, 330, 2); on[i]++ } })
    await say([tale.line]); return wait(1500)
  }
  if (stall === 'train') {
    build(k => {
      k.box('blue', [0.62, 0.62, 0.62], [-1.5, 0.62, 0], [0, 0, 0], 0.06); k.box('apple', [0.5, 0.36, 0.56], [-1.98, 0.48, 0], [0, 0, 0], 0.06); k.box('yellow', [0.76, 0.08, 0.74], [-1.5, 0.96, 0]); k.box('white', [0.3, 0.24, 0.64], [-1.5, 0.72, 0]); k.cyl('dark', 0.1, 0.07, 0.3, [-2.05, 0.8, 0])
      k.box('turq', [3, 0.14, 0.72], [0.45, 0.34, 0], [0, 0, 0], 0.04); for (const x of [-1.95, -1.4, -0.75, 0.1, 0.8, 1.65]) for (const z of [-0.33, 0.33]) { k.cyl('dark', 0.16, 0.16, 0.08, [x, 0.17, z], [Math.PI / 2, 0, 0], 20); k.cyl('gold', 0.06, 0.06, 0.1, [x, 0.17, z], [Math.PI / 2, 0, 0], 12) }
    }, 0, 1.05)
    const tens = Math.floor(a / 10), ones = a % 10, on = Array.from({ length: tens }, (_, i) => thing(crateOf(what), 0.28, -0.72 + i * 0.58, 0.66, 1)); for (let i = 0; i < ones; i++) thing(what, 0.09, -0.8 + i * 0.22, 1.02, 1.1)
    await say([tale.line], [kind === 'add' ? 0.4 : 0.45, () => run(async () => {
      if (kind === 'add') await crates(b / 10, -0.72 + tens * 0.58, 0.66, 1, 0.58, 0.28)
      else for (const o of on.slice(tens - b / 10).reverse()) { chime(1); await hop(o, V(o.position.x + 0.9, 0.3, sz + 1.9), 700, 0); await wait(200) }
    })]); return wait(500)
  }
  if (kind === 'sub') {
    const two = a > 7, shelf = (y: number, z: number) => build(k => { k.box('wood', [3.9, 0.09, 0.16], [0, y, 0]); for (const x of [-1.8, 0, 1.8]) k.box('brown', [0.09, y, 0.09], [x, y / 2, 0]) }, 0, z), row = Math.ceil(a / 2), birds = what === 'yona'
    shelf(0.62, 1.1); if (two) shelf(1.12, 0.72)
    const all = Array.from({ length: a }, (_, i) => { const up = two && i < row, n = two ? up ? row : a - row : a, at = two && !up ? i - row : i; return thing(what, birds ? 0.21 : 0.22, (at - (n - 1) / 2) * (n > 7 ? 0.44 : 0.52), up ? 1.38 : 0.88, up ? 0.72 : 1.1) })
    if (birds) every((_, t) => all.forEach((o, i) => { if (!o.userData.away) o.rotation.z = Math.sin(t * 2.4 + i * 1.3) * 0.06 }))
    return say([tale.line], [0.36, () => all.slice(a - b).forEach((o, i) => { o.userData.away = true; const from = o.position.clone(), s = o.scale.x; run(async () => { await wait(i * (b > 4 ? 280 : 420)); chime(Math.min(i, 5)); await move(birds ? 1700 : 900, k => { if (birds) { o.position.set(from.x + k * 2.4, from.y + ease(k) * 4.2, from.z - k * 1.5); o.rotation.z = 0.4 + Math.sin(k * 40) * 0.18 } else { o.position.set(from.x + ease(k) * 1.6, from.y + Math.sin(k * Math.PI) * 0.6, from.z + k * 1.2) } o.scale.setScalar(s * (birds ? 1 - k * 0.6 : 1 - ease(Math.max(0, k * 2 - 1)))) }); o.visible = false }) })]).then(() => wait(500))
  }
  if (stall === 'flowers' && tale.line.endsWith('_2')) {
    build(k => { k.box('wood', [3.7, 0.3, 1], [0, 0.15, 0]); k.box('brown', [3.5, 0.1, 0.84], [0, 0.29, 0]) }, 0, 1.05)
    const spot = (i: number) => { const back = i % 2; return [-1.5 + i * 0.25, 0.34 + 0.34, back ? 0.85 : 1.25] as const }, grow = (i: number) => { const [x, y, z] = spot(i), o = thing(what, 0.01, x, y, z); chime(i % 6); return move(700, k => { const s = Math.max(0.01, 0.34 * ease(k)); o.scale.setScalar(s); o.position.y = y - 0.34 + s }) }
    run(async () => { await Promise.all(Array.from({ length: a }, (_, i) => wait(i * 60).then(() => grow(i)))) })
    await say([tale.line], [0.42, () => run(async () => { for (let i = 0; i < b; i++) await grow(a + i) })]); return wait(600)
  }
  if (stall === 'flowers') {
    const vase = (x: number, colour: string) => { const v = thing('agartal', 0.42, x, 0.42, 0.8); v.rotation.y = 0.4; const band = add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 10, 36).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.7 }))); band.userData.own = true; band.position.set(sx + x, 0.06, sz + 0.8) }
    vase(-1.35, RED); vase(1.35, BLUE)
    run(async () => { for (const [x, n] of [[-1.35, a], [1.35, b]] as const) for (let i = 0; i < n; i++) { if (signal.aborted) return; const o = thing(what, 0.3, x + (x < 0 ? -1 : 1), 0.4, 1.8), u = n > 1 ? (i / (n - 1) - 0.5) * 2 : 0; chime(Math.min(5, i)); await hop(o, V(sx + x + u * 0.5, 1.12 - Math.abs(u) * 0.16 + (i % 2) * 0.2, sz + 0.8 + (i % 2 ? -0.12 : 0.1)), 380, 0); o.rotation.z = -u * 0.5 } })
    await say([tale.line]); return wait(1200)
  }
  if (kind === 'add') { const one = basket(-1.4, RED), two = basket(1.4, BLUE); run(async () => { await pour(a, one, -1); await pour(b, two, 1) }); await say([tale.line]) }
  else if (a > 10) { // crates of ten, and the rest in a basket
    const tens = Math.floor(a / 10), rest = a % 10, up = Math.min(3, tens)
    run(async () => { await crates(up, tens > 1 ? -1.95 : -1.3, 0.24, 1.1, 0.64, 0.31); if (tens > up) await crates(tens - up, -1.62, 0.78, 1.1, 0.64, 0.31); if (rest) await pour(rest, basket(1.35), 1, 0.7) })
    await say([tale.line]); await wait(rest ? 1200 : 0)
  } else { const to = basket(1.35); run(() => pour(a, to, -1)); await say([tale.line]) }
  await wait(500)
}
