import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { STALLS } from '../numbers/content'
import { arch, Builder, makeGate } from './gate'
import { growLeaves, makeGrass } from './look'
import type { Land, Place, Point } from './map'

/** The Street of a Hundred: a Jerusalem market along a hundred numbered stones, from left to right like a number line. x = east, z = south. */
export const STEP_LONG = 0.7
/** The middle of stone n, 1 to 100. */
export const stoneAt = (n: number): Point => [(n - 50.5) * STEP_LONG, 1.4]
/** The stone she stands on, or null beside the row. */
export const stoneNear = (x: number, z: number): number | null => { const n = Math.round(x / STEP_LONG + 50.5); return n >= 1 && n <= 100 && Math.abs(z - 1.4) < 0.55 ? n : null }
export const STALL_PLACES: Place[] = STALLS.map((s, i) => { const x = (i * 10 + 5.5 - 50.5) * STEP_LONG; return { id: s.id, node: `stall_${s.id}`, centre: [x, -2.6], stand: [x, -0.5], sign: [x, 4.35, -2.7], tint: s.tint, face: s.face } })
export const STREET: Land = { boxes: [], rounds: [], inside: (x, z) => Math.abs(x) < 38.4 && z > -1.75 && z < 3.7, grid: [-40, -4, 161, 20], start: [-36, 1] }
/** Back to the village of letters. */
export const HOME_GATE: Place = { id: 'letters', node: 'letters_gate', centre: [-37, -2.6], stand: [-37, -0.7], sign: [-37, 4.5, -2.4], tint: '#19b5a5', face: 'א ב' }

const spread = (n: number, f: (i: number, k: number) => void) => { for (let i = 0; i < n; i++) f(i, n > 1 ? i / (n - 1) - 0.5 : 0) }
/** What lies on each counter: [k, x, front height, z]. */
const GOODS: Record<string, (k: Builder) => void> = {
  apples(k) { for (const s of [-1, 0, 1]) { crate(k, s * 1.08, 1.04, 0.05); heap(k, s === 0 ? 'lime' : 'apple', s * 1.08, 1.2, 0.05) } },
  bakery(k) { for (const s of [-1, 1]) { k.box('brown', [1.4, 0.07, 0.8], [s * 0.8, 1.06, 0.05]); for (let i = 0; i < 10; i++) { k.ball('crust', 0.125, [s * 0.8 - 0.5 + (i % 5) * 0.25, 1.16, -0.1 + Math.floor(i / 5) * 0.3], [1, 0.8, 1.05]) } } for (let i = 0; i < 4; i++) k.cyl('crust', 0.1, 0.1, 0.95, [-0.6 + i * 0.4, 1.95, -0.62], [0, 0, 0.12], 14) },
  baskets(k) { for (const [x, c, f] of [[-1.05, 'red', 'orange'], [0, 'blue', 'yellow'], [1.05, 'turq', 'orange']] as const) { k.cyl(c, 0.44, 0.33, 0.42, [x, 1.22, 0.05], [0, 0, 0], 24); k.add(new THREE.TorusGeometry(0.42, 0.035, 8, 24, Math.PI), c, [x, 1.42, 0.05]); heap(k, f, x, 1.42, 0.05, 0.75) } },
  doves(k) { k.box('wood', [3.2, 0.09, 0.12], [0, 1.5, 0]); for (const x of [-1.2, 0, 1.2]) k.box('wood', [0.09, 0.5, 0.09], [x, 1.25, 0]); spread(5, (i, u) => { const x = u * 2.7; k.ball('dove', 0.12, [x, 1.67, 0], [1.5, 1, 0.9], [0, 0, 0.2]); k.ball('dove', 0.075, [x + 0.16, 1.79, 0]); k.ball('orange', 0.03, [x + 0.24, 1.78, 0]); k.ball('dove', 0.07, [x - 0.2, 1.64, 0], [1.9, 0.5, 0.8]) }) },
  scales(k) { k.cyl('gold', 0.3, 0.36, 0.1, [0, 1.08, 0]); k.cyl('gold', 0.05, 0.06, 1, [0, 1.6, 0]); k.box('gold', [2.1, 0.08, 0.08], [0, 2.02, 0], [0, 0, 0.12]); for (const [s, n] of [[-1, 2], [1, 5]]) { const y = 1.32 + s * 0.12; k.cyl('gold', 0.38, 0.22, 0.1, [s, y, 0]); for (const t of [-1, 1]) k.tube('gold', [[s + t * 0.34, y, 0], [s, y + 0.7, 0]], 0.012); for (let i = 0; i < n; i++) k.ball('yellow', 0.115, [s + Math.cos(i * 1.26) * 0.17, y + 0.13, Math.sin(i * 1.26) * 0.17]) } },
  crates(k) { for (const s of [-1, 1]) { crate(k, s * 0.95, 1.04, 0, 1.6); for (let i = 0; i < 10; i++) k.ball('orange', 0.12, [s * 0.95 - 0.5 + (i % 5) * 0.25, 1.32, -0.14 + Math.floor(i / 5) * 0.28]) } },
  flowers(k) { spread(5, (i, u) => { const x = u * 2.7, c = ['pink', 'yellow', 'purple', 'coral', 'white'][i]; k.cyl(['turq', 'blue'][i % 2], 0.2, 0.15, 0.4, [x, 1.22, 0.05], [0, 0, 0], 18); for (let j = 0; j < 6; j++) { const a = j * 1.05, r = j ? 0.18 : 0; k.cyl('leaf', 0.015, 0.015, 0.4, [x + Math.cos(a) * r * 0.6, 1.55, 0.05 + Math.sin(a) * r * 0.6], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4], 6); k.ball(c, 0.095, [x + Math.cos(a) * r, 1.78 - r * 0.3, 0.05 + Math.sin(a) * r], [1, 0.75, 1]); k.ball('gold', 0.035, [x + Math.cos(a) * r, 1.85 - r * 0.3, 0.06 + Math.sin(a) * r]) } }) },
  icecream(k) { spread(6, (i, u) => { const x = u * 2.7; k.box(['pink', 'orange', 'lime', 'purple', 'apple', 'turq'][i], [0.24, 0.5, 0.12], [x, 1.5, 0.05], [0, 0, 0], 0.05); k.box('wood', [0.06, 0.24, 0.04], [x, 1.16, 0.05]) }) },
  store(k) { for (const [x, y] of [[-1.05, 0], [0, 0], [1.05, 0], [-0.52, 0.42], [0.52, 0.42]]) { crate(k, x, 1.04 + y, 0, 0.95); for (let i = 0; i < 10; i++) k.ball('apple', 0.085, [x - 0.32 + (i % 5) * 0.16, 1.28 + y, -0.09 + Math.floor(i / 5) * 0.18]) } },
  train(k) { for (const [i, c] of ['apple', 'turq', 'orange'].entries()) { const x = -1.1 + i * 1.1; k.box(c, [0.95, 0.4, 0.55], [x, 1.42, 0.05], [0, 0, 0], 0.07); for (const s of [-1, 1]) for (const z of [-0.2, 0.3]) k.cyl('dark', 0.13, 0.13, 0.07, [x + s * 0.28, 1.18, z], [Math.PI / 2, 0, 0], 18) } k.cyl('dark', 0.09, 0.12, 0.3, [-1.35, 1.75, 0.05]); k.box('blue', [0.4, 0.4, 0.5], [-0.85, 1.75, 0.05]) },
}
const crate = (k: Builder, x: number, y: number, z: number, w = 0.95) => { k.box('wood', [w, 0.08, 0.75], [x, y + 0.03, z]); for (const s of [-1, 1]) { k.box('wood', [w, 0.18, 0.05], [x, y + 0.14, z + s * 0.37]); k.box('wood', [0.05, 0.18, 0.75], [x + s * w / 2, y + 0.14, z]) } }
const heap = (k: Builder, c: string, x: number, y: number, z: number, s = 1) => { for (let i = 0; i < 9; i++) k.ball(c, 0.12, [x + ((i % 3) - 1) * 0.25 * s, y, z + (Math.floor(i / 3) - 1) * 0.2 * s]); for (let i = 0; i < 4; i++) k.ball(c, 0.12, [x + ((i % 2) - 0.5) * 0.25 * s, y + 0.17, z + (Math.floor(i / 2) - 0.5) * 0.2 * s]) }

function stall(i: number): THREE.Group {
  const p = STALL_PLACES[i], k = new Builder(), a = ['red', 'orange', 'turq', 'blue', 'lime', 'purple', 'pink', 'turq', 'purple', 'lime'][i]
  k.box('wood', [3.6, 0.1, 1.15], [0, 0.98, 0]); k.box('stone3', [3.4, 0.94, 0.9], [0, 0.47, 0]); for (const x of [-1.15, 0, 1.15]) k.box(a, [0.95, 0.6, 0.06], [x, 0.5, 0.47])
  for (const x of [-1.85, 1.85]) for (const z of [-0.85, 0.75]) k.cyl('wood', 0.055, 0.065, z > 0 ? 2.5 : 3.05, [x, z > 0 ? 1.25 : 1.52, z], [0, 0, 0], 12)
  for (let n = 0; n < 9; n++) { const x = -1.84 + n * 0.46, c = n % 2 ? 'cream' : a; k.box(c, [0.465, 0.05, 1.95], [x, 2.77, -0.02], [0.3, 0, 0], 0.02); k.cyl(c, 0.232, 0.232, 0.05, [x, 2.44, 0.92], [Math.PI / 2, 0, 0], 20) }
  GOODS[p.id](k)
  k.g.position.set(p.centre[0], 0, p.centre[1] - 0.1); return k.bake(p.node)
}
/** Houses of Jerusalem stone behind the stalls, each a little different. */
function houses(from: number, to: number): THREE.Group {
  const k = new Builder()
  for (let i = from; i < to; i++) {
    const x = -38.5 + i * 5.5 + 2.75, h = [4.6, 5.8, 5, 6.4, 4.8, 5.5, 6][(i * 3) % 7], w = 5.3, z = -6.6, c = ['stone', 'stone3', 'stone2'][i % 3]
    k.box(c, [w, h, 3], [x, h / 2, z], [0, 0, 0], 0.05); k.box('stone2', [w + 0.2, 0.2, 3.2], [x, h, z])
    for (const s of [-1, 1]) for (const y of h > 5.4 ? [2.9, 4.4] : [3]) { k.add(arch(0.95, 1.25, 0.12), 'stone3', [x + s * 1.35, y - 0.06, z + 1.5]); k.add(arch(0.7, 1.05, 0.14), 'window', [x + s * 1.35, y, z + 1.52]); k.box('stone3', [1.1, 0.1, 0.3], [x + s * 1.35, y - 0.08, z + 1.6]); if ((i + s + y) % 2 < 1) for (const d of [-0.3, 0, 0.3]) k.ball(d ? 'leaf' : ['pink', 'coral', 'purple'][i % 3], 0.17, [x + s * 1.35 + d, y + 0.06, z + 1.68]) }
    if (i % 3 === 0) { k.add(new THREE.SphereGeometry(1.35, 32, 14, 0, 6.2832, 0, Math.PI / 2), 'stone3', [x, h + 0.1, z]); k.ball('gold', 0.14, [x, h + 1.52, z]) }
    else if (i % 3 === 1) k.add(new THREE.ConeGeometry(3.1, 1.3, 4, 1).rotateY(Math.PI / 4), 'red', [x, h + 0.7, z], [0, 0, 0], [1.2, 1, 0.8])
    else for (const s of [-1, 0, 1]) k.box('stone3', [0.8, 0.45, 0.3], [x + s * 1.8, h + 0.3, z + 1.4])
  }
  return k.bake('houses', { roof: true })
}
/** After every ten stones: a pole with the number on a plaque, and strings of flags from pole to pole, behind her so that nothing hides the road. */
function tens(): THREE.Group {
  const k = new Builder(), y = 3.45, z = -1.95
  for (let t = 1; t <= 10; t++) {
    const x = stoneAt(t * 10)[0] + STEP_LONG / 2
    k.cyl('wood', 0.06, 0.07, y, [x, y / 2, z], [0, 0, 0], 12); k.ball('gold', 0.11, [x, y + 0.06, z]); k.box('wood', [0.92, 0.72, 0.09], [x, 1.75, z + 0.09], [0, 0, 0], 0.04)
    if (t > 9) continue
    k.tube('white', [[x, y, z], [x + 3.5, y - 0.36, z], [x + 7, y, z]], 0.014)
    for (let i = 0; i < 11; i++) { const u = (i - 5) / 5.6; k.cyl(['pink', 'yellow', 'turq', 'purple'][(i + t) % 4], 0.13, 0, 0.25, [x + 3.5 + u * 3.5, y - 0.49 + u * u * 0.36, z], [0, 0, 0], 3) }
  }
  return k.bake('tens', { always: true })
}
function garden(): THREE.Group {
  const k = new Builder()
  k.box('grass', [120, 0.1, 40], [0, -0.06, 24]); k.box('path', [80, 0.1, 7.6], [0, -0.03, 0.7]); k.box('stone2', [80, 0.12, 0.35], [0, 0.03, -2.15])
  for (let i = 0; i < 20; i++) { const x = -38 + i * 4; k.box('stone', [3.9, 0.42, 0.45], [x, 0.21, 4.5]); if (i % 2) for (const d of [-0.5, 0, 0.5]) k.ball(['pink', 'yellow', 'coral'][(i + d * 2 + 3) % 3 | 0], 0.12, [x + d, 0.56, 4.5]) }
  for (let i = 0; i < 9; i++) { const x = -36 + i * 9; k.cyl('brown', 0.12, 0.17, 1.4, [x, 0.7, 7.5 + (i % 3)], [0, 0, 0], 12); k.ball(i % 2 ? 'olive' : 'leaf', 0.95, [x, 1.9, 7.5 + (i % 3)], [1.15, 0.9, 1.1]) }
  for (const x of [-40.5, 40.5]) for (const z of [-3, -0.5, 2, 4.6]) { k.cyl('brown', 0.1, 0.12, 0.6, [x, 0.3, z], [0, 0, 0], 10); k.add(new THREE.ConeGeometry(0.72, 4.4, 18), 'cypress', [x, 2.7, z]) }
  return k.bake('garden')
}

/** All numbers on one picture, ten by ten, so that a hundred stones are drawn in one step. */
function numbers(from: number, to: number, step: number, colour: (n: number) => string): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 1280; const x = c.getContext('2d')!; x.direction = 'ltr'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'
  for (let n = from, i = 0; n <= to; n += step, i++) { x.font = `700 ${n < 10 ? 100 : n < 100 ? 88 : 66}px Rubik`; x.fillStyle = colour(n); const m = x.measureText(String(n)); x.fillText(String(n), (i % 10) * 128 + 64, Math.floor(i / 10) * 128 + 64 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
const cellUv = (g: THREE.BufferGeometry, i: number) => { const uv = g.getAttribute('uv'); for (let v = 0; v < uv.count; v++) uv.setXY(v, ((i % 10) + uv.getX(v)) / 10, 1 - (Math.floor(i / 10) + 1 - uv.getY(v)) / 10); return g }
const label = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 })

export interface Street { object: THREE.Group; parts: THREE.Object3D[]; leaves: THREE.InstancedMesh[]; lawns: { to: number; mesh: THREE.InstancedMesh }[]; /** lights the stone under her feet */ step(n: number | null, dt: number, calm: boolean): void }
export async function makeStreet(time: { value: number }): Promise<Street> {
  await document.fonts.load('700 100px Rubik', '0123456789').catch(() => {})
  const pause = () => new Promise(r => setTimeout(r)), object = new THREE.Group(); object.name = 'street'
  const parts: THREE.Object3D[] = [], put = (o: THREE.Object3D) => { object.add(o); parts.push(o) }
  put(garden()); put(tens()); await pause()
  for (let i = 0; i < 14; i += 7) { put(houses(i, i + 7)); await pause() }
  for (let i = 0; i < STALLS.length; i++) { put(stall(i)); if (i % 3 === 2) await pause() }
  put(makeGate(HOME_GATE.centre, HOME_GATE.node, ['turq', 'lime']))
  // the hundred stones: two colours for each five, and gold for every whole ten
  const k = new Builder(), signs: THREE.BufferGeometry[] = []
  for (let n = 1; n <= 100; n++) { const [x, z] = stoneAt(n); k.box(n % 10 === 0 ? 'yellow' : Math.floor((n - 1) / 5) % 2 ? 'cream' : 'white', [0.64, 0.12, 0.9], [x, 0.05, z], [0, 0, 0], 0.03); signs.push(cellUv(new THREE.PlaneGeometry(0.58, 0.58).rotateX(-Math.PI / 2).translate(x, 0.118, z), n - 1)) }
  const row = k.bake('stones', { always: true }), top = new THREE.Mesh(mergeGeometries(signs), label(numbers(1, 100, 1, n => n % 10 === 0 ? '#7a3b00' : '#4a3690'))); top.receiveShadow = true; top.name = 'stone-numbers'; put(row); row.add(top)
  const plaques = new THREE.Mesh(mergeGeometries(Array.from({ length: 10 }, (_, i) => cellUv(new THREE.PlaneGeometry(0.66, 0.66).translate(stoneAt((i + 1) * 10)[0] + STEP_LONG / 2, 1.75, -1.8), i))), label(numbers(10, 100, 10, () => '#fffdf7'))); plaques.name = 'ten-numbers'; object.add(plaques)
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.56, 4, 1, Math.PI / 4), new THREE.MeshBasicMaterial({ color: '#7c4dff', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); glow.rotation.x = -Math.PI / 2; glow.scale.set(0.95, 1.3, 1); glow.position.y = 0.125; object.add(glow)
  await pause()
  const lawns = [{ to: 40, mesh: makeGrass(15000, (_, z) => z > 5, time, [5, 15], [-42, 42]) }], leaves = growLeaves(object, 60, time, 7000)
  for (const m of [lawns[0].mesh, ...leaves]) object.add(m)
  return { object, parts, leaves, lawns, step(n, dt, calm) {
    const m = glow.material, want = n ? 1 : 0; m.opacity += (want - m.opacity) * (calm ? 1 : Math.min(1, dt * 10)); glow.visible = m.opacity > 0.02; if (n) glow.position.set(stoneAt(n)[0], 0.125, stoneAt(n)[1])
  } }
}
