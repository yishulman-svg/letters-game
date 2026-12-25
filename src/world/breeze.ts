import * as THREE from 'three'

/** סוּפוֹנִית, the little wind: a round face on a turning swirl of air, with a curl of hair and a flower she must have picked up on the way. */
export interface Breeze { object: THREE.Group; /** where she wants to be */ goal: THREE.Vector3; /** closed eyes and puffed cheeks */ puff: number; /** she is sorry */ sad: boolean; /** 0 hidden, 1 there */ here: number; step(dt: number, t: number, calm: boolean, face: THREE.Vector3): void }
export function makeBreeze(): Breeze {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); g.name = 'breeze'; g.add(body); body.add(head)
  const mat = (color: string, glow = 0.25, opacity = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.55, ...(opacity < 1 ? { transparent: true, opacity, depthWrite: false } : {}) })
  const air = mat('#a9dcff', 0.32), light = mat('#e4f5ff', 0.4), dark = new THREE.MeshStandardMaterial({ color: '#2b2140', roughness: 0.35 }), white = new THREE.MeshBasicMaterial({ color: '#ffffff' }), pink = mat('#ff9fc4', 0.3), gold = mat('#ffc93c', 0.4), veil = mat('#c9ebff', 0.35, 0.5)
  const ball = (m: THREE.Material, r: number, p: [number, number, number], s: [number, number, number] = [1, 1, 1], to: THREE.Object3D = head) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), m); o.position.set(...p); o.scale.set(...s); to.add(o); return o }
  /** a ribbon of air that gets thinner towards its end */
  const ribbon = (pts: THREE.Vector3[], wide: (k: number) => number, m: THREE.Material, to: THREE.Object3D) => {
    const curve = new THREE.CatmullRomCurve3(pts), N = 72, R = 10, geo = new THREE.TubeGeometry(curve, N, 1, R), pos = geo.getAttribute('position'), c = new THREE.Vector3(), v = new THREE.Vector3()
    for (let i = 0; i <= N; i++) { curve.getPointAt(i / N, c); const w = wide(i / N); for (let j = 0; j <= R; j++) { const q = i * (R + 1) + j; v.fromBufferAttribute(pos, q).sub(c).multiplyScalar(w).add(c); pos.setXYZ(q, v.x, v.y, v.z) } }
    geo.computeVertexNormals(); const o = new THREE.Mesh(geo, m); to.add(o); return o
  }
  ball(air, 0.34, [0, 0, 0], [1.06, 0.97, 0.98])
  const eyes = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * 0.125, 0.03, 0.305); head.add(e); ball(dark, 0.062, [0, 0, 0], [0.85, 1.25, 0.5], e); ball(white, 0.021, [0.016, 0.032, 0.026], [1, 1, 1], e); return e })
  const cheeks = [-1, 1].map(s => ball(pink, 0.062, [s * 0.215, -0.075, 0.245], [1, 0.7, 0.45]))
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 20, Math.PI * 0.86), dark); smile.position.set(0, -0.055, 0.325); smile.rotation.set(0.12, 0, Math.PI * 1.07); head.add(smile)
  const mouth = ball(dark, 0.04, [0, -0.1, 0.32], [1, 1, 0.5]); mouth.visible = false
  // hair: three curls blown to one side
  for (const [a, size, tilt] of [[0, 1, 0], [0.9, 0.78, 0.5], [-0.9, 0.78, -0.45]] as const) {
    const curl = new THREE.Group(); curl.position.set(Math.sin(a) * 0.16, 0.27, -0.02); curl.rotation.z = -tilt; curl.scale.setScalar(size); head.add(curl)
    ribbon(Array.from({ length: 14 }, (_, i) => { const k = i / 13, q = k * 5.2, r = 0.15 * (1 - k * 0.72); return new THREE.Vector3(0.1 + Math.sin(q - 1.6) * r, 0.17 - Math.cos(q - 1.6) * r - 0.13 * (1 - k) * (k < 0.2 ? 1 - k * 5 : 0), 0) }), k => 0.085 * (1 - k * 0.62), light, curl)
  }
  const flower = new THREE.Group(); flower.position.set(-0.24, 0.23, 0.17); flower.rotation.set(-0.3, -0.7, 0.2); head.add(flower)
  for (let i = 0; i < 5; i++) ball(pink, 0.05, [Math.cos(i * 1.257) * 0.062, Math.sin(i * 1.257) * 0.062, 0], [1, 1, 0.4], flower); ball(gold, 0.036, [0, 0, 0.02], [1, 1, 0.6], flower)
  // the swirl below
  const swirl = new THREE.Group(); swirl.position.y = -0.2; body.add(swirl)
  for (const [off, m] of [[0, air], [Math.PI, light]] as const) ribbon(Array.from({ length: 26 }, (_, i) => { const k = i / 25, a = off + k * 11, r = 0.27 * (1 - k) ** 0.8 + 0.02; return new THREE.Vector3(Math.cos(a) * r, -k * 0.78, Math.sin(a) * r) }), k => 0.085 * (1 - k) + 0.012, m, swirl)
  const wide = ribbon(Array.from({ length: 30 }, (_, i) => { const k = i / 29, a = k * 8, r = 0.52 - k * 0.32; return new THREE.Vector3(Math.cos(a) * r, 0.12 - k * 0.7, Math.sin(a) * r) }), k => 0.03 * Math.sin(Math.PI * k) + 0.002, veil, swirl)
  const hands = [-1, 1].map(s => ball(air, 0.085, [s * 0.4, -0.25, 0.1], [1, 0.9, 0.9], body))
  const petals = Array.from({ length: 5 }, (_, i) => ball([pink, gold, light][i % 3], 0.036, [0, 0, 0], [1.5, 0.35, 1], body))
  g.traverse(o => { o.castShadow = true }); wide.castShadow = false; g.scale.setScalar(0.001); g.visible = false
  const speed = new THREE.Vector3(), want = new THREE.Vector3(); let blink = 2
  const self: Breeze = {
    object: g, goal: new THREE.Vector3(0, 2, 0), puff: 0, sad: false, here: 0,
    step(dt, t, calm, face) {
      const s = g.scale.x + (Math.max(0.001, self.here) - g.scale.x) * (1 - Math.exp(-dt * 6)); g.scale.setScalar(s); g.visible = s > 0.02; if (!g.visible) { g.position.copy(self.goal); return }
      want.copy(self.goal).sub(g.position); const far = want.length(), quick = Math.min(9, 0.6 + far * 2.6); if (far > 1e-3) want.multiplyScalar(quick / far); else want.set(0, 0, 0)
      if (far > 40) g.position.copy(self.goal); else { speed.lerp(want, 1 - Math.exp(-dt * 5)); g.position.addScaledVector(speed, dt) }
      const bob = calm ? 0 : Math.sin(t * 2.2) * 0.07; body.position.y = bob
      const to = Math.atan2(face.x - g.position.x, face.z - g.position.z); g.rotation.y += Math.atan2(Math.sin(to - g.rotation.y), Math.cos(to - g.rotation.y)) * (1 - Math.exp(-dt * 6))
      body.rotation.z = calm ? 0 : Math.sin(t * 1.4) * 0.07; head.rotation.x = -0.12 * self.puff; swirl.rotation.y = calm ? 0 : -t * (3.4 + self.puff * 9); swirl.rotation.x = Math.min(0.5, speed.length() * 0.08)
      if ((blink -= dt) < 0) blink = 2 + Math.random() * 3; const shut = self.puff > 0.5 || blink < 0.12
      for (const e of eyes) e.scale.y = shut ? 0.12 : 1
      for (const [i, c] of cheeks.entries()) { const k = 1 + self.puff * 0.9; c.scale.set(k, 0.7 * k, 0.45 + self.puff * 0.5); hands[i].position.y = -0.25 + (calm ? 0 : Math.sin(t * 2.6 + i * 1.5) * 0.05) + self.puff * 0.12 }
      smile.visible = self.puff < 0.5; mouth.visible = !smile.visible; smile.rotation.z = Math.PI * (self.sad ? 0.07 : 1.07); smile.position.y = self.sad ? -0.135 : -0.055; if (self.sad) head.rotation.x = 0.16
      petals.forEach((p, i) => { const a = (calm ? 0 : t * 2.1) + i * 1.257; p.position.set(Math.cos(a) * 0.62, -0.28 + Math.sin(a * 1.3 + i) * 0.22, Math.sin(a) * 0.62); p.rotation.set(a, a * 1.4, 0) })
    },
  }
  return self
}
