import * as THREE from 'three'
import { paint } from './look'

/** Gabi the turtle, modelled in code: rounded shell with raised plates, scarf, and legs that paddle as he walks. */
export function makeGabi(): { object: THREE.Group; move: (t: number, speed: number, calm: boolean) => void; /** a small jump for joy */ hop(): void } {
  const g = new THREE.Group(), body = new THREE.Group()
  g.add(body)
  const mats = new Map<string, THREE.MeshStandardMaterial>()
  const mat = (name: string, hex: string) => mats.get(name) ?? mats.set(name, new THREE.MeshStandardMaterial({ name, color: hex })).get(name)!
  const skin = mat('turtle', '#a9d77b'), shell = mat('shell', '#4f9a63'), plate = mat('plate', '#7cc07a'), rim = mat('rim', '#f0ce82')
  const black = mat('black', '#2b2140'), white = mat('white', '#ffffff'), scarf = mat('scarf', '#7c4dff'), blush = mat('blush', '#f59a8b'), smile = mat('smile', '#b9474e')
  const ball = (m: THREE.Material, r: number, pos: number[], s = [1, 1, 1], parent: THREE.Object3D = body, detail = 32) => {
    const o = new THREE.Mesh(new THREE.SphereGeometry(r, detail, Math.round(detail * 0.7)), m)
    o.position.set(pos[0], pos[1], pos[2]); o.scale.set(s[0], s[1], s[2]); parent.add(o); return o
  }
  ball(rim, 0.56, [0, 0.33, 0], [1, 0.3, 1.12]); ball(shell, 0.53, [0, 0.35, 0], [1, 0.82, 1.12], body, 48)
  // Plates sit on the shell and follow its curve.
  const onShell = (a: number, tilt: number, r: number) => {
    const n = new THREE.Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a))
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, 0.05, 6), plate)
    hex.position.set(n.x * 0.53, 0.35 + n.y * 0.435, n.z * 0.594)
    hex.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(n.x / 0.53, n.y / 0.435, n.z / 0.594).normalize())
    body.add(hex)
  }
  onShell(0, 0, 0.18)
  for (let i = 0; i < 6; i++) onShell(i * Math.PI / 3 + 0.5, 0.72, 0.155)
  for (let i = 0; i < 9; i++) onShell(i * Math.PI / 4.5, 1.22, 0.115)
  const head = new THREE.Group(); head.position.set(0, 0.62, 0.72); body.add(head)
  ball(skin, 0.17, [0, -0.17, -0.17], [1, 1.3, 1.1], head); ball(skin, 0.27, [0, 0.06, 0.02], [1, 0.95, 0.98], head, 40)
  for (const s of [-1, 1]) {
    ball(black, 0.056, [s * 0.115, 0.1, 0.245], [0.85, 1.25, 0.5], head); ball(white, 0.018, [s * 0.115 + 0.015, 0.132, 0.273], [1, 1, 1], head, 12)
    ball(blush, 0.045, [s * 0.18, 0.01, 0.205], [1, 0.65, 0.4], head, 16)
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.011, 8, 20, Math.PI * 0.8), smile)
  mouth.position.set(0, 0.045, 0.268); mouth.rotation.set(0.12, 0, Math.PI * 1.1); head.add(mouth)
  const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.055, 14, 32), scarf)
  wrap.position.set(0, -0.17, -0.12); wrap.rotation.x = Math.PI / 2 - 0.35; head.add(wrap)
  const tail = ball(scarf, 0.07, [0.15, -0.29, 0.06], [0.75, 1.9, 0.45], head); tail.rotation.z = 0.3
  ball(skin, 0.07, [0, 0.27, -0.62], [0.8, 0.7, 1.6])
  const legs = [[0.36, 0.38], [-0.36, 0.38], [0.36, -0.36], [-0.36, -0.36]].map(([x, z]) => {
    const l = new THREE.Group(); l.position.set(x, 0.28, z); body.add(l)
    ball(skin, 0.13, [0, -0.12, 0.02], [0.95, 1.2, 1.15], l); return l
  })
  paint(g, { animated: true }); let from = -1, joy = false
  return {
    object: g, hop() { joy = true },
    move(t, speed, calm) {
      const k = Math.min(1, speed / 2)
      legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 13 + (i % 3 ? Math.PI : 0)) * 0.6 * k })
      body.position.y = calm ? 0 : Math.abs(Math.sin(t * 13)) * 0.035 * k + Math.sin(t * 2) * 0.008
      if (joy) { joy = false; from = t } const j = (t - from) / 1.1; if (from >= 0 && j >= 0 && j < 1) { if (!calm) body.position.y += Math.abs(Math.sin(j * Math.PI * 2)) * 0.22 * (1 - j * 0.5) } else from = -1
      body.rotation.z = calm ? 0 : Math.sin(t * 6.5) * 0.045 * k
      head.rotation.y = calm ? 0 : Math.sin(t * 0.9) * 0.22 * (1 - k); head.rotation.z = calm ? 0 : Math.sin(t * 1.3) * 0.06 * (1 - k)
    },
  }
}
