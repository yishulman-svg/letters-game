import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

/** Many small shapes that never move against each other, as one shape for each colour. It looks the same and is much lighter to draw.
 *  The shapes it was made of stay as they are: others may be using them. */
export function fuse(from: THREE.Object3D): THREE.Group {
  from.updateMatrixWorld(true)
  const out = new THREE.Group(), by = new Map<THREE.Material, THREE.BufferGeometry[]>(), home = from.matrixWorld.clone().invert(), at = new THREE.Matrix4()
  from.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return
    const g = m.geometry.clone(); at.multiplyMatrices(home, m.matrixWorld); g.applyMatrix4(at); g.morphAttributes = {}; g.clearGroups()
    for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n)
    const count = g.getAttribute('position').count; if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2))
    const index = g.index ? Array.from(g.index.array) : Array.from({ length: count }, (_, i) => i)
    if (at.determinant() < 0) for (let i = 0; i + 2 < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]] // a mirrored shape keeps its outside outside
    g.setIndex(index); const k = m.material as THREE.Material; by.set(k, [...by.get(k) ?? [], g])
  })
  for (const [k, all] of by) { const m = new THREE.Mesh(all.length > 1 ? mergeGeometries(all) : all[0], k); m.castShadow = m.receiveShadow = true; out.add(m) }
  return out
}
