import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ALEFBET } from '../content/order'
import { air, LAMPS, lamps } from './colour'
import { Kit } from './kit'
import { paint } from './look'
import type { Place, Point } from './map'

/** The poles of the string of lanterns, north of the square. Nobody can walk through them (see ROUNDS). */
export const POLES: Point[] = [[-6.3, -2.3], [0.6, -6.1], [6.5, -2.3]]
const TOP = 5.95, SAG = 0.55, CELLS = 6
/** Where each lantern hangs: א on the right, and on to the left, as one reads. */
export function lanternSpots(count: number): [number, number, number][] {
  const right = Math.floor(count / 2)
  return Array.from({ length: count }, (_, i) => {
    const first = i < right, n = first ? right : count - right, k = ((first ? i : i - right) + 0.75) / (n + 0.5), [a, b] = first ? [POLES[2], POLES[1]] : [POLES[1], POLES[0]]
    return [a[0] + (b[0] - a[0]) * k, TOP - SAG * 4 * k * (1 - k) - 0.3, a[1] + (b[1] - a[1]) * k]
  })
}
export interface Lanterns { object: THREE.Group; /** which letters she has learned */ show(done: string[], instantly?: boolean): void; step(dt: number, t: number, calm: boolean): void; spot(letter: string): THREE.Vector3; /** how many are lit */ readonly lit: number }
/** One lantern for every letter. It lights up when the letter is learned, and shines in the evening. */
export function makeLanterns(places: Place[]): Lanterns {
  const g = new THREE.Group(), k = new Kit(), order = ALEFBET.filter(l => places.some(p => p.id === l)), spots = lanternSpots(order.length); g.name = 'lanterns'
  for (const [x, z] of POLES) { k.cyl('brown', 0.07, 0.1, TOP + 0.1, [x, TOP / 2, z]); k.ball('gold', 0.16, [x, TOP + 0.2, z]); k.cyl('cream', 0.2, 0.26, 0.3, [x, 0.15, z]) }
  for (const [a, b] of [[POLES[2], POLES[1]], [POLES[1], POLES[0]]]) k.tube('brown', Array.from({ length: 9 }, (_, i) => { const s = i / 8; return [a[0] + (b[0] - a[0]) * s, TOP - SAG * 4 * s * (1 - s), a[1] + (b[1] - a[1]) * s] as [number, number, number] }), 0.022)
  k.g.traverse(o => { o.castShadow = true }); paint(k.g, { always: true, melts: true }); g.add(k.g)
  // all letters on one picture
  const c = document.createElement('canvas'); c.width = c.height = CELLS * 128; const x = c.getContext('2d')!, map = new THREE.CanvasTexture(c)
  const write = () => { x.clearRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.font = '700 92px Rubik'; x.textAlign = 'center'; order.forEach((l, i) => { const m = x.measureText(l === 'י' ? 'ב' : l); x.fillText(l, (i % CELLS + 0.5) * 128, (Math.floor(i / CELLS) + 0.5) * 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2) }); map.needsUpdate = true }
  write(); void document.fonts.load('700 92px Rubik', 'א').then(write, () => {})
  const pts = [[0.1, 0.3], [0.2, 0.26], [0.27, 0.12], [0.285, 0], [0.27, -0.12], [0.2, -0.26], [0.1, -0.3]].map(p => new THREE.Vector2(...p as [number, number])).reverse(), body = new THREE.LatheGeometry(pts, 20), cap = (y: number) => new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12).translate(0, y, 0)
  const part = (geo: THREE.BufferGeometry, v: number) => { const o = geo.index ? geo.toNonIndexed() : geo; o.setAttribute('cap', new THREE.Float32BufferAttribute(new Float32Array(o.getAttribute('position').count).fill(v), 1)); return o }
  const geo = mergeGeometries([part(body, 0), part(cap(0.32), 1), part(cap(-0.32), 1), part(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5).translate(0, 0.42, 0), 1)]), n = order.length
  const cell = new Float32Array(n * 2), glow = new Float32Array(n), tint = new Float32Array(n * 3), col = new THREE.Color()
  order.forEach((l, i) => { cell.set([i % CELLS, CELLS - 1 - Math.floor(i / CELLS)], i * 2); col.set(places.find(p => p.id === l)!.tint).toArray(tint, i * 3) })
  const aGlow = new THREE.InstancedBufferAttribute(glow, 1); geo.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 2)); geo.setAttribute('glow', aGlow); geo.setAttribute('tint', new THREE.InstancedBufferAttribute(tint, 3))
  const mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uAir: air }, toneMapped: false,
    vertexShader: `attribute float cap, glow; attribute vec2 cell; attribute vec3 tint; varying float vCap, vG; varying vec2 vCell; varying vec3 vT, vP, vN; varying float vFar; void main(){ vFar=distance(cameraPosition,(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz); vCap=cap; vG=glow; vCell=cell; vT=tint; vP=position; vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; uniform vec4 uAir; varying float vCap, vG; varying vec2 vCell; varying vec3 vT, vP, vN; varying float vFar;
      void main(){ if(smoothstep(1.9,2.9,vFar)<=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard; // one that hangs right before the eye steps aside
        float day=1.-uAir.y, light=.62+.38*max(0.,dot(normalize(vN),normalize(vec3(-.5,.7,.6)))); vec3 paper=mix(vec3(.72,.7,.76),mix(vT,vec3(1.),.12),vG);
        vec3 c=paper*light*mix(.42,1.,day); float mid=1.-smoothstep(0.,.34,abs(vP.y)); vec3 hot=mix(vT*vT*1.25,vec3(1.,.82,.45),.3+.35*mid); c=mix(c,hot*(.75+.85*mid),vG*mix(.3,1.,uAir.y)); c*=1.-.14*smoothstep(.75,1.,abs(sin(atan(vP.x,vP.z)*5.)));
        vec2 q=vP.xy*vec2(sign(vP.z),1.)/.4+.5; if(vCap<.5&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ float a=texture2D(map,(vCell+q)/${CELLS}.).a; c=mix(c,mix(vec3(.33,.3,.42)*mix(.5,1.,day),mix(vec3(1.3,1.27,1.15),vec3(.36,.08,.1),uAir.y),vG),a); }
        if(vCap>.5) c=mix(vec3(.42,.27,.14),vec3(.85,.62,.2),vG)*light*mix(.45,1.,day);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }), n); mesh.frustumCulled = false; g.add(mesh)
  const goal = new Float32Array(n), o = new THREE.Object3D(), swing = new Float32Array(n)
  return {
    object: g, get lit() { return goal.reduce((a, b) => a + b, 0) },
    spot: letter => new THREE.Vector3(...spots[Math.max(0, order.indexOf(letter))]),
    show(done, instantly = false) { order.forEach((l, i) => { const on = done.includes(l) ? 1 : 0; if (on && !goal[i]) swing[i] = 1; goal[i] = on; if (instantly) { glow[i] = on; swing[i] = 0 } }); aGlow.needsUpdate = true },
    step(dt, t, calm) {
      if (!g.visible) return
      for (let i = 0; i < n; i++) {
        if (glow[i] !== goal[i]) { glow[i] += Math.sign(goal[i] - glow[i]) * Math.min(Math.abs(goal[i] - glow[i]), dt * 0.9); aGlow.needsUpdate = true }
        swing[i] = Math.max(0, swing[i] - dt * 0.35); const [px, py, pz] = spots[i], s = calm ? 0 : Math.sin(t * 1.5 + i * 0.7) * 0.06 + Math.sin(t * 9) * 0.35 * swing[i]
        o.position.set(px + s * 0.3, py - 0.42, pz); o.rotation.set(s * 0.5, 0, s); o.scale.setScalar(1.05 * (1 + 0.35 * Math.sin(Math.min(1, swing[i] * 1.2) * Math.PI))); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}

/** Lights the ground from the lamps nearest to her. The last one belongs to her, so that a lesson in the evening is never dark. */
export function lampsNear(sources: readonly [number, number, number, number][], x: number, z: number, own: number): void {
  if (!air.value.y) return
  const near = sources.map(s => [Math.hypot(s[0] - x, s[2] - z), s] as const).sort((a, b) => a[0] - b[0]).slice(0, LAMPS - 1)
  lamps.value.forEach((v, i) => { const [d, s] = near[i] ?? [99, null]; if (i === LAMPS - 1) v.set(x, 2.1, z + 0.9, own); else if (s) v.set(s[0], s[1], s[2], s[3] * Math.min(1, Math.max(0, (34 - d) / 10))); else v.set(0, -99, 0, 0) })
}
