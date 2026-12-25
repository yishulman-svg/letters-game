import * as THREE from 'three'

/** Small modelling kit for story objects. */
const COLOURS: Record<string, string> = {
  red: '#e8403f', white: '#fffaf0', cream: '#f6e3bd', wall: '#f0d6a2', black: '#2b2140', yellow: '#ffc93c', orange: '#ff8a1f', brown: '#8a5230', crust: '#c9812f', bake: '#e0a04a',
  green: '#3fa35a', lime: '#8fd06a', blue: '#3f7df5', glass: '#9fdcf7', pink: '#ff7fb0', blush: '#f59a8b', purple: '#7c4dff', turquoise: '#19b5a5', grey: '#b9b3c4', dove: '#e9e4ee', rock: '#8c86a8', mane: '#c9641c', lion: '#f3b647', smile: '#b9474e', metal: '#d9b45a', flame: '#ffb01f', core: '#fff0a0', night: '#31488f',
  sand: '#e6bd7c', olive: '#93a53c', gold: '#f4c23a', silver: '#c5ccd9', sky: '#8fcdf5', lilac: '#c7b0ff', leaf: '#4fb05f', coral: '#ff7d5c', teal: '#0f8f86', soap: '#ffc4dc', tan: '#cf9a5e', skin: '#f2c09a',
}
const mats = new Map<string, THREE.MeshStandardMaterial>()
export const mat = (c: string) => mats.get(c) ?? mats.set(c, new THREE.MeshStandardMaterial({ name: 'thing-' + c, color: COLOURS[c] })).get(c)!
export type V = [number, number, number]

/** Balls and rods of the same size are one shape in memory. Nobody may change or dispose of them: they belong to every object. */
const shapes = new Map<string, THREE.BufferGeometry>()
const shared = (key: string, make: () => THREE.BufferGeometry) => shapes.get(key) ?? shapes.set(key, make()).get(key)!

export class Kit {
  g = new THREE.Group()
  add(geo: THREE.BufferGeometry, c: string, p: V = [0, 0, 0], r: V = [0, 0, 0], s: V = [1, 1, 1]) {
    const m = new THREE.Mesh(geo, mat(c)); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s); this.g.add(m); return m
  }
  ball(c: string, r: number, p: V, s: V = [1, 1, 1], rot: V = [0, 0, 0]) { return this.add(shared(`ball ${r}`, () => new THREE.SphereGeometry(r, r < 0.13 ? 14 : 32, r < 0.13 ? 10 : 22)), c, p, rot, s) }
  box(c: string, s: V, p: V, r: V = [0, 0, 0], round = 0.03) {
    const [w, h, d] = s, k = Math.min(round, w / 3, h / 3, d / 3), sh = new THREE.Shape(), a = w / 2 - k, b = h / 2 - k
    sh.moveTo(-a, -b); sh.lineTo(a, -b); sh.lineTo(a, b); sh.lineTo(-a, b); sh.closePath()
    const e = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * k, bevelThickness: k, bevelSize: k, bevelSegments: 3 }); e.translate(0, 0, -d / 2 + k)
    return this.add(e, c, p, r)
  }
  cyl(c: string, r0: number, r1: number, h: number, p: V, r: V = [0, 0, 0], n = 32) { return this.add(shared(`rod ${r0} ${r1} ${h} ${n}`, () => new THREE.CylinderGeometry(r0, r1, h, n)), c, p, r) }
  tube(c: string, pts: V[], r: number, p: V = [0, 0, 0]) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), 32, r, 10), c, p) }
  face(y: number, z: number, w: number) {
    for (const s of [-1, 1]) { this.ball('black', 0.055, [s * w, y, z], [0.9, 1.25, 0.6]); this.ball('white', 0.018, [s * w + 0.015, y + 0.03, z + 0.032]); this.ball('blush', 0.05, [s * (w + 0.09), y - 0.12, z - 0.03], [1, 0.65, 0.4]) }
  }
}
export const flat = (pts: [number, number][], depth: number) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); return g }
