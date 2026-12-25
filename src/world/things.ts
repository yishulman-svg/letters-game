import * as THREE from 'three'
import glyphs from '../content/glyphs.json'
import { paint } from './look'

/** Story objects and letters, modelled in code. Each fits roughly in a ball of radius 1 around its origin. */
const COLOURS: Record<string, string> = {
  red: '#e8403f', white: '#fffaf0', cream: '#f6e3bd', wall: '#f0d6a2', black: '#2b2140', yellow: '#ffc93c', orange: '#ff8a1f', brown: '#8a5230', crust: '#c9812f', bake: '#e0a04a',
  green: '#3fa35a', lime: '#8fd06a', blue: '#3f7df5', glass: '#9fdcf7', pink: '#ff7fb0', blush: '#f59a8b', purple: '#7c4dff', turquoise: '#19b5a5', grey: '#b9b3c4', dove: '#e9e4ee', rock: '#8c86a8', mane: '#c9641c', lion: '#f3b647', smile: '#b9474e', metal: '#d9b45a', flame: '#ffb01f', core: '#fff0a0', night: '#31488f',
}
const mats = new Map<string, THREE.MeshStandardMaterial>()
const mat = (c: string) => mats.get(c) ?? mats.set(c, new THREE.MeshStandardMaterial({ name: 'thing-' + c, color: COLOURS[c] })).get(c)!
type V = [number, number, number]

class Kit {
  g = new THREE.Group()
  add(geo: THREE.BufferGeometry, c: string, p: V = [0, 0, 0], r: V = [0, 0, 0], s: V = [1, 1, 1]) {
    const m = new THREE.Mesh(geo, mat(c)); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s); this.g.add(m); return m
  }
  ball(c: string, r: number, p: V, s: V = [1, 1, 1], rot: V = [0, 0, 0]) { return this.add(new THREE.SphereGeometry(r, r < 0.13 ? 14 : 32, r < 0.13 ? 10 : 22), c, p, rot, s) }
  box(c: string, s: V, p: V, r: V = [0, 0, 0], round = 0.03) {
    const [w, h, d] = s, k = Math.min(round, w / 3, h / 3, d / 3), sh = new THREE.Shape(), a = w / 2 - k, b = h / 2 - k
    sh.moveTo(-a, -b); sh.lineTo(a, -b); sh.lineTo(a, b); sh.lineTo(-a, b); sh.closePath()
    const e = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * k, bevelThickness: k, bevelSize: k, bevelSegments: 3 }); e.translate(0, 0, -d / 2 + k)
    return this.add(e, c, p, r)
  }
  cyl(c: string, r0: number, r1: number, h: number, p: V, r: V = [0, 0, 0], n = 32) { return this.add(new THREE.CylinderGeometry(r0, r1, h, n), c, p, r) }
  tube(c: string, pts: V[], r: number, p: V = [0, 0, 0]) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), 32, r, 10), c, p) }
  face(y: number, z: number, w: number) {
    for (const s of [-1, 1]) { this.ball('black', 0.055, [s * w, y, z], [0.9, 1.25, 0.6]); this.ball('white', 0.018, [s * w + 0.015, y + 0.03, z + 0.032]); this.ball('blush', 0.05, [s * (w + 0.09), y - 0.12, z - 0.03], [1, 0.65, 0.4]) }
  }
}
const flat = (pts: [number, number][], depth: number) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); return g }
const banana = (k: Kit, tilt: number, z: number) => {
  const N = 40, arc = Array.from({ length: 9 }, (_, i) => { const a = -2.75 + i * 0.27; return new THREE.Vector3(Math.cos(a) * 0.95, Math.sin(a) * 0.95 + 0.55, 0) })
  const curve = new THREE.CatmullRomCurve3(arc), geo = new THREE.TubeGeometry(curve, N, 0.23, 14), pos = geo.getAttribute('position'), c = new THREE.Vector3(), v = new THREE.Vector3()
  for (let i = 0; i <= N; i++) { curve.getPointAt(i / N, c); const t = i / N, f = Math.min(1, 0.28 + 2.4 * Math.min(t, 1 - t)); for (let j = 0; j <= 14; j++) { const q = i * 15 + j; v.fromBufferAttribute(pos, q).sub(c).multiplyScalar(f).add(c); pos.setXYZ(q, v.x, v.y, v.z) } }
  geo.computeVertexNormals(); const g = new THREE.Group()
  g.add(new THREE.Mesh(geo, mat('yellow')))
  for (const t of [0, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), mat('brown')); curve.getPointAt(t, e.position); g.add(e) }
  g.rotation.z = tilt; g.position.set(0, 0, z); k.g.add(g)
}

const MAKE: Record<string, (k: Kit) => void> = {
  balon(k) {
    k.ball('red', 0.72, [0, 0.25, 0], [1, 1.14, 1]); k.ball('white', 0.13, [-0.27, 0.62, 0.52], [0.8, 1.3, 0.4], [0, 0, -0.5]); k.cyl('red', 0.03, 0.12, 0.14, [0, -0.62, 0])
    k.tube('white', [[0, -0.68, 0], [0.07, -0.82, 0], [-0.06, -0.96, 0], [0.04, -1.1, 0]], 0.014)
  },
  bayit(k) {
    k.box('wall', [1.3, 0.95, 1], [0, -0.32, 0]); k.add(new THREE.ConeGeometry(1.14, 0.72, 4), 'red', [0, 0.51, 0], [0, Math.PI / 4, 0], [1, 1, 0.82]); k.box('brown', [0.32, 0.56, 0.06], [0, -0.51, 0.51]); k.ball('yellow', 0.035, [0.1, -0.5, 0.56])
    for (const s of [-1, 1]) { k.box('white', [0.32, 0.32, 0.05], [s * 0.42, -0.2, 0.5]); k.box('glass', [0.25, 0.25, 0.05], [s * 0.42, -0.2, 0.52]) } k.box('wall', [0.18, 0.42, 0.18], [0.42, 0.62, -0.1])
  },
  banana(k) { banana(k, -0.25, 0.12); banana(k, 0.12, -0.14) },
  arnav(k) {
    k.ball('dove', 0.46, [0, -0.48, 0], [1, 1.05, 0.9]); k.ball('white', 0.3, [0, -0.5, 0.2], [1, 1.1, 0.8]); k.ball('dove', 0.42, [0, 0.1, 0.1], [1.05, 0.95, 0.95])
    for (const s of [-1, 1]) { k.ball('dove', 0.14, [s * 0.2, 0.72, 0], [0.9, 3, 0.6], [0, 0, -s * 0.14]); k.ball('pink', 0.09, [s * 0.2, 0.7, 0.05], [0.8, 3.2, 0.5], [0, 0, -s * 0.14]); k.ball('white', 0.17, [s * 0.24, -0.87, 0.22], [0.9, 0.6, 1.4]); k.ball('dove', 0.11, [s * 0.3, -0.35, 0.3], [0.8, 1.5, 0.8]) }
    k.face(0.17, 0.47, 0.17); k.ball('pink', 0.045, [0, 0.06, 0.52], [1.2, 0.8, 0.7]); k.ball('white', 0.09, [-0.06, -0.02, 0.45]); k.ball('white', 0.09, [0.06, -0.02, 0.45]); k.box('white', [0.09, 0.1, 0.03], [0, -0.12, 0.5])
  },
  avatiach(k) {
    const half = (r: number) => { const s = new THREE.Shape(); s.absarc(0, 0, r, Math.PI, 2 * Math.PI, false); s.closePath(); return s }, ex = (r: number, d: number) => { const g = new THREE.ExtrudeGeometry(half(r), { depth: d, bevelThickness: 0.02, bevelSize: 0.02, curveSegments: 40 }); g.translate(0, 0.42, -d / 2); return g }
    k.add(ex(0.98, 0.34), 'green', [0, 0, 0], [0, 0, 0.12]); k.add(ex(0.9, 0.38), 'cream', [0, 0, 0], [0, 0, 0.12]); k.add(ex(0.83, 0.42), 'red', [0, 0.01, 0], [0, 0, 0.12])
    for (const [x, y] of [[-0.5, 0.2], [-0.18, 0.14], [0.16, 0.2], [0.48, 0.24], [-0.32, -0.08], [0.02, -0.14], [0.34, -0.06]]) k.ball('black', 0.05, [x, y, 0.235], [0.75, 1.3, 0.4])
  },
  armon(k) {
    k.box('cream', [1.1, 0.8, 0.5], [0, -0.5, 0]); for (let i = -2; i <= 2; i++) k.box('cream', [0.14, 0.15, 0.5], [i * 0.23, -0.05, 0]); k.box('purple', [0.32, 0.42, 0.05], [0, -0.68, 0.26]); k.cyl('purple', 0.16, 0.16, 0.05, [0, -0.47, 0.26], [Math.PI / 2, 0, 0])
    for (const [x, h, r] of [[-0.68, 1.15, 0.24], [0.68, 1.15, 0.24], [0, 1.5, 0.26]]) { const z = x ? 0 : -0.25, top = -0.9 + h; k.cyl('cream', r, r, h, [x, -0.9 + h / 2, z]); k.cyl('pink', 0, r + 0.08, 0.46, [x, top + 0.23, z]); k.ball('yellow', 0.045, [x, top + 0.48, z]); k.box('night', [0.11, 0.2, 0.05], [x, top - 0.26, z + r - 0.01]) }
  },
  lavi(k) {
    k.ball('lion', 0.42, [0, -0.52, -0.05], [1, 1.05, 0.95]); k.ball('cream', 0.27, [0, -0.54, 0.16], [1, 1.1, 0.8])
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; k.ball('mane', 0.21, [Math.cos(a) * 0.46, 0.18 + Math.sin(a) * 0.46, -0.02]) } k.ball('mane', 0.5, [0, 0.18, -0.12]); k.ball('lion', 0.43, [0, 0.18, 0.14], [1.03, 0.97, 0.85])
    for (const s of [-1, 1]) { k.ball('lion', 0.13, [s * 0.33, 0.58, 0.12], [1, 1, 0.6]); k.ball('blush', 0.07, [s * 0.33, 0.58, 0.19], [1, 1, 0.4]); k.ball('cream', 0.13, [s * 0.09, 0.02, 0.47], [1, 0.8, 0.7]); k.ball('lion', 0.16, [s * 0.24, -0.86, 0.2], [1, 0.65, 1.3]); k.ball('lion', 0.12, [s * 0.34, -0.4, 0.22], [0.8, 1.6, 0.8]) }
    k.face(0.25, 0.49, 0.17); k.ball('brown', 0.065, [0, 0.1, 0.56], [1.25, 0.8, 0.7]); k.add(new THREE.TorusGeometry(0.07, 0.012, 8, 18, Math.PI), 'smile', [0, -0.03, 0.545], [0, 0, Math.PI]); k.tube('lion', [[0.3, -0.75, -0.3], [0.62, -0.7, -0.3], [0.72, -0.4, -0.25]], 0.045); k.ball('mane', 0.11, [0.73, -0.32, -0.25])
  },
  lachmania(k) {
    k.ball('crust', 0.86, [0, -0.12, 0], [1, 0.66, 0.86]); k.ball('bake', 0.8, [0, 0.0, 0.02], [0.98, 0.64, 0.86]); k.ball('cream', 0.82, [0, -0.36, 0], [0.92, 0.36, 0.82])
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.13 * Math.sqrt(i), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.85 + 0.12; const y = 0.512 * Math.sqrt(Math.max(0, 1 - (x / 0.784) ** 2 - ((z - 0.02) / 0.688) ** 2)); k.ball('white', 0.035, [x, y, z], [1, 0.6, 1.7], [0, a, 0]) } k.g.rotation.x = 0.45
  },
  lapid(k) {
    k.cyl('brown', 0.15, 0.09, 1.0, [0, -0.5, 0]); for (const y of [-0.75, -0.35]) k.cyl('metal', 0.16, 0.15, 0.07, [0, y, 0]); k.cyl('metal', 0.32, 0.17, 0.26, [0, 0.08, 0])
    const f = (c: string, r: number, h: number, z: number) => k.add(new THREE.LatheGeometry([[0, 0], [0.75, 0.12], [1, 0.32], [0.82, 0.55], [0.4, 0.8], [0, 1]].map(([x, y]) => new THREE.Vector2(x * r, y * h)), 28), c, [0, 0.16, z]); f('orange', 0.36, 0.92, 0); f('flame', 0.27, 0.66, 0.14); f('core', 0.16, 0.4, 0.27)
  },
  chatul(k) {
    k.ball('orange', 0.42, [0, -0.5, 0], [1, 1.1, 0.9]); k.ball('white', 0.25, [0, -0.5, 0.2], [1, 1.2, 0.8]); k.ball('orange', 0.45, [0, 0.16, 0.1], [1.08, 0.9, 0.9])
    for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.17, 0.34, 20), 'orange', [s * 0.29, 0.6, 0.06], [0, 0, -s * 0.22]); k.add(new THREE.ConeGeometry(0.1, 0.22, 20), 'pink', [s * 0.285, 0.585, 0.15], [0, 0, -s * 0.22]); k.ball('white', 0.11, [s * 0.075, 0.03, 0.46], [1, 0.8, 0.7]); k.ball('white', 0.14, [s * 0.2, -0.88, 0.2], [1, 0.6, 1.3]); for (const a of [-0.12, 0.08]) k.cyl('white', 0.009, 0.009, 0.36, [s * 0.36, 0.05 - a * 0.3, 0.46], [0, 0, Math.PI / 2 + s * a]) }
    for (const x of [-0.12, 0, 0.12]) k.ball('mane', 0.05, [x, 0.5, 0.31], [0.55, 1.7, 0.5], [-0.6, 0, 0]); k.face(0.23, 0.47, 0.18); k.ball('pink', 0.045, [0, 0.1, 0.54], [1.2, 0.8, 0.7]); k.tube('orange', [[0.3, -0.75, -0.2], [0.68, -0.7, -0.2], [0.72, -0.2, -0.15], [0.6, 0.02, -0.12]], 0.075)
  },
  chalon(k) {
    k.box('glass', [1.0, 1.24, 0.06], [0, 0.03, 0]); for (const x of [-0.53, 0, 0.53]) k.box('white', [0.09, 1.36, 0.14], [x, 0.03, 0]); for (const y of [-0.62, 0.03, 0.68]) k.box('white', [1.14, 0.09, 0.14], [0, y, 0]); k.box('wall', [1.36, 0.12, 0.34], [0, -0.74, 0.08])
    for (const s of [-1, 1]) { k.box('turquoise', [0.34, 1.34, 0.07], [s * 0.78, 0.03, 0.05], [0, -s * 0.35, 0]); for (let i = 0; i < 6; i++) k.box('blue', [0.24, 0.05, 0.03], [s * 0.77, -0.45 + i * 0.19, 0.1], [0, -s * 0.35, 0]) } k.ball('pink', 0.09, [-0.3, -0.6, 0.2]); k.ball('yellow', 0.09, [0, -0.6, 0.22]); k.ball('red', 0.09, [0.3, -0.6, 0.2])
  },
  chalil(k) {
    k.cyl('cream', 0.13, 0.11, 1.5, [0, -0.12, 0]); k.cyl('brown', 0.16, 0.14, 0.13, [0, 0.45, 0]); k.cyl('cream', 0.08, 0.13, 0.3, [0, 0.78, 0]); k.cyl('brown', 0.125, 0.17, 0.2, [0, -0.86, 0]); k.box('black', [0.09, 0.08, 0.04], [0, 0.6, 0.115])
    for (let i = 0; i < 6; i++) k.ball('black', 0.036, [0, 0.27 - i * 0.18, 0.118], [1, 1, 0.4]); k.g.children.forEach(c => c.scale.multiplyScalar(1)); const g = new THREE.Group(); g.add(...k.g.children); g.rotation.z = -0.6; k.g.add(g)
  },
  har(k) {
    const peak = (c: string, r: number, h: number, p: V) => { const g = new THREE.ConeGeometry(r, h, 9, 5), q = g.getAttribute('position'); for (let i = 0; i < q.count; i++) { const y = q.getY(i) / h + 0.5, w = 1 + 0.09 * Math.sin(Math.atan2(q.getZ(i), q.getX(i)) * 3 + y * 5); q.setX(i, q.getX(i) * w); q.setZ(i, q.getZ(i) * w) } g.computeVertexNormals(); k.add(g, c, p) }
    peak('rock', 0.86, 1.5, [0, 0.02, 0]); peak('white', 0.36, 0.6, [0, 0.52, 0]); peak('rock', 0.5, 0.85, [0.55, -0.33, 0.15]); peak('rock', 0.42, 0.65, [-0.6, -0.42, 0.2]); k.ball('green', 1, [0, -0.76, 0.1], [1.05, 0.16, 0.75]); for (const [x, z] of [[-0.5, 0.62], [-0.28, 0.7], [0.42, 0.68], [0.68, 0.52]]) k.add(new THREE.ConeGeometry(0.1, 0.3, 14), 'lime', [x, -0.52, z])
  },
  hadas(k) {
    k.tube('brown', [[0.05, -1, 0], [0, -0.4, 0], [-0.04, 0.3, 0], [0, 0.85, 0]], 0.035); const leaf = flat([[0, 0], [0.09, 0.1], [0.11, 0.22], [0, 0.44], [-0.11, 0.22], [-0.09, 0.1]], 0.02)
    for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const g = new THREE.Group(), m = new THREE.Mesh(leaf, mat(j % 2 ? 'green' : 'lime')); m.rotation.x = 0.75; g.add(m); g.position.y = -0.72 + i * 0.205; g.rotation.y = j * 2.094 + i * 0.35 + 0.5; g.scale.setScalar(1.12 - i * 0.05); k.g.add(g) } const top = k.add(leaf, 'lime', [0, 0.8, 0]); top.scale.setScalar(0.7)
  },
  hagada(k) {
    k.box('night', [1.2, 1.56, 0.1], [0, 0, 0.1]); k.box('white', [1.12, 1.48, 0.14], [0.03, 0, 0]); k.box('night', [1.2, 1.56, 0.06], [0, 0, -0.1]); k.box('night', [0.08, 1.56, 0.24], [0.6, 0, 0]); k.box('metal', [1.02, 1.36, 0.02], [-0.02, 0, 0.15]); k.box('night', [0.94, 1.28, 0.02], [-0.02, 0, 0.16])
    k.cyl('bake', 0.3, 0.3, 0.05, [-0.2, -0.24, 0.2], [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) k.ball('brown', 0.02, [-0.36 + (i % 3) * 0.16, -0.4 + Math.floor(i / 3) * 0.16, 0.232]); k.cyl('metal', 0.15, 0.08, 0.26, [0.24, 0.0, 0.24]); k.cyl('metal', 0.03, 0.03, 0.2, [0.24, -0.2, 0.24]); k.cyl('metal', 0.03, 0.14, 0.07, [0.24, -0.32, 0.24]); k.cyl('red', 0.13, 0.13, 0.02, [0.24, 0.13, 0.24])
    k.add(new THREE.TorusGeometry(0.13, 0.018, 8, 3), 'metal', [-0.02, 0.4, 0.18], [0, 0, Math.PI / 2]); k.add(new THREE.TorusGeometry(0.13, 0.018, 8, 3), 'metal', [-0.02, 0.4, 0.18], [0, 0, -Math.PI / 2])
  },
  // ---- helpers for stories and words
  chala(k) { for (let i = 0; i < 7; i++) { const t = (i - 3) / 3, r = 0.42 * (1 - 0.45 * t * t); for (const s of [-1, 1]) k.ball(s > 0 ? 'crust' : 'bake', r, [t * 0.82 + s * 0.06, s * 0.09, s * 0.12], [0.62, 0.8, 0.85], [0, 0, s * 0.6]) } for (let i = 0; i < 20; i++) k.ball('white', 0.022, [-0.75 + i * 0.08, 0.31 - 0.18 * ((i - 9.5) / 10) ** 2, 0.12 + 0.13 * Math.sin(i * 2.1)], [1.6, 0.6, 1]); k.g.rotation.x = 0.25 },
  heart(k) { const s = new THREE.Shape(); s.moveTo(0, -0.7); s.bezierCurveTo(-1.3, 0.15, -0.65, 1.05, 0, 0.38); s.bezierCurveTo(0.65, 1.05, 1.3, 0.15, 0, -0.7); const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 8, curveSegments: 24 }); g.translate(0, 0, -0.1); k.add(g, 'red') },
  drop(k) { for (const [x, y, r] of [[0, 0.05, 0.5], [-0.62, -0.42, 0.26], [0.6, -0.35, 0.3]]) { k.add(new THREE.LatheGeometry([[0, -1], [0.62, -0.82], [0.95, -0.35], [0.9, 0.05], [0.55, 0.6], [0.2, 1.15], [0, 1.5]].map(([a, b]) => new THREE.Vector2(a * r, b * r)), 32), 'blue', [x, y, 0]); k.ball('white', r * 0.17, [x - r * 0.35, y, r * 0.8], [0.7, 1.4, 0.5]) } },
  basket(k) { k.cyl('crust', 0.5, 0.36, 0.5, [0, -0.2, 0]); k.add(new THREE.TorusGeometry(0.5, 0.06, 10, 32), 'bake', [0, 0.05, 0], [Math.PI / 2, 0, 0]); k.add(new THREE.TorusGeometry(0.46, 0.04, 10, 32, Math.PI), 'bake', [0, 0.05, 0]); k.ball('red', 0.18, [-0.18, 0.12, 0.12]); k.ball('orange', 0.18, [0.17, 0.12, 0.1]); k.ball('lime', 0.18, [0, 0.13, -0.18]) },
  door(k) { const s = new THREE.Shape(); s.moveTo(-0.5, -1); s.lineTo(0.5, -1); s.lineTo(0.5, 0.45); s.absarc(0, 0.45, 0.5, 0, Math.PI, false); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelThickness: 0.03, bevelSize: 0.03, curveSegments: 24 }); k.add(g, 'blue'); for (const y of [-0.55, 0.15]) for (const x of [-0.22, 0.22]) k.box('glass', [0.3, 0.45, 0.05], [x, y, 0.14]); k.ball('yellow', 0.06, [0.36, -0.2, 0.19]) },
  cards(k) { for (const s of [-1, 1]) { k.box('white', [0.8, 1.1, 0.06], [s * 0.46, 0, 0], [0, 0, -s * 0.08]); k.box('turquoise', [0.68, 0.98, 0.03], [s * 0.46, 0, 0.03], [0, 0, -s * 0.08]); k.ball('yellow', 0.2, [s * 0.46, 0, 0.06], [1, 1, 0.3]); for (let i = 0; i < 6; i++) k.ball('white', 0.11, [s * 0.46 + Math.cos(i * 1.047) * 0.25, Math.sin(i * 1.047) * 0.25, 0.05], [1, 1, 0.3]) } },
}

const made = new Map<string, THREE.Group>()
export function makeThing(id: string): THREE.Group {
  if (!made.has(id)) { const k = new Kit(); MAKE[id](k); const inner = k.g; paint(inner, { animated: true }); made.set(id, inner) }
  const g = new THREE.Group(); g.add(made.get(id)!.clone()); return g
}
export const canMake = (id: string): boolean => id in MAKE

/** A rounded 3D letter, about 1.8 tall, centred. */
export function makeLetter(id: string, tint: string): THREE.Mesh {
  const path = new THREE.ShapePath()
  for (const [t, ...n] of (glyphs as unknown as Record<string, [string, ...number[]][]>)[id]) {
    if (t === 'M') path.moveTo(n[0], n[1]); else if (t === 'L') path.lineTo(n[0], n[1])
    else if (t === 'Q') path.quadraticCurveTo(n[0], n[1], n[2], n[3]); else if (t === 'C') path.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5])
  }
  const geo = new THREE.ExtrudeGeometry(path.toShapes(), { depth: 14, bevelThickness: 4, bevelSize: 2.4, bevelSegments: 6, curveSegments: 14 })
  geo.center(); geo.scale(0.03, 0.03, 0.03)
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tint, roughness: 0.35, emissive: tint, emissiveIntensity: 0.18 }))
  m.castShadow = true
  return m
}
