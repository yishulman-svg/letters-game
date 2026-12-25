import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Kit, type V } from './kit'
import { paint } from './look'
import type { Point } from './map'

const PALETTE: Record<string, string> = { stone: '#e9d3a6', stone2: '#d9bc86', stone3: '#f4e5c4', wood: '#b57b4a', red: '#f2545b', leaf: '#4fa35a', olive: '#93a871', cypress: '#2f7d4f', path: '#f0ddb8', grass: '#8ccb5e', cream: '#fff3d9', white: '#fffdf7', dark: '#5b4a86', window: '#5d8fc4', orange: '#ff9a2e', yellow: '#ffd23f', pink: '#ff7fb0', purple: '#8f63ff', turq: '#2ec4b6', blue: '#4d8dff', lime: '#9bd36a', crust: '#d08a3c', brown: '#8a5230', gold: '#e8b23a', apple: '#e8403f', coral: '#ff7d5c', dove: '#f1edf5' }
const mats = new Map<string, THREE.MeshStandardMaterial>()
/** The same kit as for small objects, with colours that the paint knows: stone looks like stone, wood like wood. */
export class Builder extends Kit {
  add(geo: THREE.BufferGeometry, c: string, p: V = [0, 0, 0], r: V = [0, 0, 0], s: V = [1, 1, 1]) {
    const mesh = new THREE.Mesh(geo, mats.get(c) ?? mats.set(c, new THREE.MeshStandardMaterial({ name: c, color: PALETTE[c] })).get(c)!); mesh.position.set(...p); mesh.rotation.set(...r); mesh.scale.set(...s); this.g.add(mesh); return mesh
  }
  /** One shape for each colour, so that a whole stall costs only a few drawing steps. */
  bake(name: string, o: Parameters<typeof paint>[1] = {}): THREE.Group {
    const by = new Map<THREE.Material, THREE.BufferGeometry[]>(); this.g.updateMatrixWorld(true)
    this.g.traverse(x => { const m = x as THREE.Mesh; if (!m.isMesh) return; const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld), k = m.material as THREE.Material; by.set(k, [...by.get(k) ?? [], g]) })
    const out = new THREE.Group(); out.name = name
    for (const [m, gs] of by) { out.add(new THREE.Mesh(mergeGeometries(gs), m)); gs.forEach(g => g.dispose()) }
    paint(out, o); return out
  }
}
export const arch = (w: number, h: number, depth: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 18 }); g.translate(0, 0, -depth / 2); return g }
/** An open arch: a wall of `w` by `h` with a round-topped opening. */
const portal = (w: number, h: number, hole: number, high: number, depth: number) => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(([x, y]) => new THREE.Vector2(x, y))), o = new THREE.Path(); o.moveTo(-hole / 2, 0.001); o.lineTo(hole / 2, 0.001); o.lineTo(hole / 2, high - hole / 2); o.absarc(0, high - hole / 2, hole / 2, 0, Math.PI, false); o.closePath(); s.holes.push(o); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -depth / 2); return g }

/** A stone gate with a bright doorway, and blocks on top that show where it leads. The same in both worlds. */
export function makeGate(at: Point, node: string, door: [string, string]): THREE.Group {
  const k = new Builder()
  k.add(portal(3.1, 3.3, 1.9, 2.75, 0.55), 'stone3', [0, 0, 0]); k.box('stone2', [3.5, 0.26, 0.75], [0, 3.38, 0]); for (const s of [-1, 1]) { k.box('stone2', [0.72, 0.3, 0.75], [s * 1.25, 0.15, 0]); k.ball('gold', 0.17, [s * 1.45, 3.68, 0]) }
  k.add(arch(1.86, 2.72, 0.08), door[0], [0, 0, -0.16]); k.add(arch(1.4, 2.3, 0.08), door[1], [0, 0, -0.12]); k.add(arch(0.9, 1.8, 0.08), 'yellow', [0, 0, -0.08]); k.add(arch(0.42, 1.25, 0.08), 'white', [0, 0, -0.04])
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.06 + i * 0.11); k.ball(['pink', 'yellow', 'turq', 'purple', 'orange'][i % 5], 0.1, [Math.cos(a) * 1.16, 1.8 + Math.sin(a) * 1.16, 0.3]) }
  k.cyl('path', 1.7, 1.75, 0.06, [0, 0.03, 0.9], [0, 0, 0], 40)
  k.g.position.set(at[0], 0, at[1]); return k.bake(node, { always: true })
}
