import * as THREE from 'three'
import { GIFTS, giftsFor } from '../learning/levels'
import { Kit } from './kit'
import { paint } from './look'
import { CORNER, CORNER_STOOLS } from './map'
import { makeThing } from './things'

/** Her own corner: a rug and eight stools. The empty stools show how many gifts are still to come. */
export function makeCorner() {
  const group = new THREE.Group(), k = new Kit(); group.name = 'corner'
  const [cx, cz] = CORNER.centre
  k.cyl('purple', 3, 3, 0.05, [0, 0.03, 0], [0, 0, 0], 64); k.cyl('cream', 2.78, 2.78, 0.05, [0, 0.04, 0], [0, 0, 0], 64); k.cyl('pink', 2.3, 2.3, 0.05, [0, 0.05, 0], [0, 0, 0], 64); k.cyl('cream', 2.1, 2.1, 0.05, [0, 0.06, 0], [0, 0, 0], 64)
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.ball(i % 2 ? 'turquoise' : 'yellow', 0.1, [Math.cos(a) * 2.54, 0.06, Math.sin(a) * 2.54], [1, 0.3, 1]) }
  for (const [x, z] of CORNER_STOOLS) { k.cyl('brown', 0.07, 0.09, 0.5, [x - cx, 0.27, z - cz]); k.cyl('turquoise', 0.42, 0.42, 0.1, [x - cx, 0.55, z - cz]); k.cyl('white', 0.34, 0.34, 0.02, [x - cx, 0.61, z - cz]) }
  // a string of little flags behind it all
  for (const s of [-1, 1]) { k.cyl('brown', 0.07, 0.08, 2.6, [s * 3.1, 1.3, -1.7]); k.ball('gold', 0.13, [s * 3.1, 2.66, -1.7]) }
  k.tube('white', [[-3.1, 2.5, -1.7], [0, 2.05, -1.7], [3.1, 2.5, -1.7]], 0.02)
  for (let i = 0; i < 9; i++) { const x = -2.6 + i * 0.65, y = 2.05 + (x / 3.1) ** 2 * 0.45; k.cyl(['pink', 'yellow', 'turquoise', 'purple'][i % 4], 0.17, 0, 0.34, [x, y - 0.17, -1.7], [0, 0, 0], 3) }
  k.g.position.set(cx, 0, cz); k.g.traverse(o => { o.castShadow = o.receiveShadow = true }); paint(k.g); group.add(k.g)

  // one flower for every finished journey, planted around the rug
  const bed = new THREE.Group(), flowers: { o: THREE.Object3D; size: number }[] = []; bed.position.set(cx, 0, cz); group.add(bed)
  const shown: { o: THREE.Object3D; hop: number; size: number; full: number }[] = []
  return {
    object: group,
    show(places: number, instantly = false) {
      const n = giftsFor(places)
      while (shown.length > n) shown.pop()!.o.removeFromParent()
      while (shown.length < n) {
        const i = shown.length, [x, z] = CORNER_STOOLS[i], o = makeThing(GIFTS[i]), box = new THREE.Box3().setFromObject(o), full = 0.95 / Math.max(box.max.y - box.min.y, (box.max.x - box.min.x) * 0.9)
        o.position.set(x, 0.63 - box.min.y * full, z); o.scale.setScalar(instantly ? full : 0.01); o.traverse(m => { m.castShadow = true; m.userData.gift = i }); o.userData.y = o.position.y
        group.add(o); shown.push({ o, hop: 0, size: instantly ? 1 : 0, full })
      }
    },
    /** As many flowers as journeys. A new one grows while she looks. */
    garden(n: number, instantly = false) {
      n = Math.min(n, 30); while (flowers.length > n) flowers.pop()!.o.removeFromParent()
      while (flowers.length < n) { const i = flowers.length, a = 0.42 + (i * 5 % 12) / 12 * 2.3, r = 3.35 + Math.floor(i / 12) * 0.5, o = makeThing(i % 3 === 1 ? 'vered' : 'perach'), box = new THREE.Box3().setFromObject(o); o.position.set(Math.cos(a) * r, -box.min.y * 0.5, Math.sin(a) * r); o.rotation.y = i * 1.7; o.userData.full = 0.5; o.scale.setScalar(instantly ? 0.5 : 0.01); bed.add(o); flowers.push({ o, size: instantly ? 1 : 0 }) }
      const { o } = flowers.at(-1) ?? { o: null }; return o ? [cx + o.position.x, cz + o.position.z] as [number, number] : null
    },
    /** She tapped here: a gift hops. */
    tap(hit: THREE.Object3D): boolean { const i = hit.userData.gift; if (i === undefined || !shown[i]) return false; shown[i].hop = 1; return true },
    move(dt: number, t: number, calm: boolean, near: boolean) {
      if (!near) return
      for (const f of flowers) if (f.size < 1) { f.size = Math.min(1, f.size + dt * 0.55); f.o.scale.setScalar(Math.max(0.01, (1 + 2.2 * (f.size - 1) ** 3 + 1.2 * (f.size - 1) ** 2) * 0.5)) }
      for (const [i, s] of shown.entries()) {
        s.size = Math.min(1, s.size + dt * 0.9); s.hop = Math.max(0, s.hop - dt * 0.9)
        const back = 1 + 2.2 * (s.size - 1) ** 3 + 1.2 * (s.size - 1) ** 2
        s.o.scale.setScalar(Math.max(0.01, back * s.full)); s.o.position.y = s.o.userData.y + Math.abs(Math.sin(s.hop * 9.42)) * 0.4 * s.hop; s.o.rotation.y = calm ? 0 : Math.sin(t * 0.8 + i) * 0.3 + s.hop * 6.28
      }
    },
  }
}

/** The big chanukiah on the city wall, during Chanukah only. `lights` = tonight's number. */
export function makeChanukiah(lights: number): { object: THREE.Group; move(t: number): void } {
  const k = new Kit(), flames: THREE.Mesh[] = []
  k.box('gold', [1.3, 0.16, 0.5], [0, 0.08, 0]); k.cyl('gold', 0.08, 0.1, 1.5, [0, 0.8, 0]); k.box('gold', [4.6, 0.16, 0.22], [0, 1.3, 0], [0, 0, 0], 0.06)
  const fire = new THREE.MeshBasicMaterial({ color: '#ffb52e', toneMapped: false })
  const candle = (x: number, y: number, h: number, lit: boolean) => { k.cyl('gold', 0.13, 0.09, 0.12, [x, y, 0]); if (!lit) return; k.cyl('white', 0.07, 0.07, h, [x, y + h / 2 + 0.05, 0]); const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), fire); f.position.set(x, y + h + 0.2, 0); f.scale.set(0.8, 1.7, 0.8); k.g.add(f); flames.push(f) }
  candle(0, 1.55, 0.55, true)
  // The first candle stands on the right; each night one more is added to its left.
  for (let n = 1; n <= 8; n++) candle(n <= 4 ? 2.55 - n * 0.5 : 1.95 - n * 0.5, 1.42, 0.5, n <= lights)
  return { object: k.g, move(t) { flames.forEach((f, i) => { f.scale.y = 1.7 + Math.sin(t * 7 + i * 1.7) * 0.2; f.position.x += (Math.sin(t * 3 + i) * 0.0004) }) } }
}
/** 0 outside Chanukah, else tonight's number of candles (from the evening before the first day). */
export function chanukahLights(now: Date): number {
  const evening = new Date(now.getTime() + (now.getHours() >= 17 ? 7 : 0) * 36e5) // after dark the next Jewish day has begun
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-hebrew', { day: 'numeric', month: 'long' })
    for (let n = 1; n <= 8; n++) { const p = f.formatToParts(new Date(evening.getTime() - (n - 1) * 864e5)), get = (t: string) => p.find(x => x.type === t)?.value; if (get('day') === '25' && get('month') === 'Kislev') return n }
  } catch { /* an old browser without the Hebrew calendar */ }
  return 0
}
