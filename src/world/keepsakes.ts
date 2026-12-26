import * as THREE from 'three'
import { scrap } from '../activities/craft'
import type { About } from '../learning/about'
import type { Pt } from '../activities/strokes'
import { CHOICES, choiceOf } from '../content/talks'
import { fuse } from './fuse'
import { Kit } from './kit'
import { paint } from './look'
import { CORNER } from './map'
import { HOME_GATE } from './stones'
import { makeThing } from './things'

type Ctx = CanvasRenderingContext2D
/** Her name as she wrote it, from right to left, as large as fits. */
function writeInk(x: Ctx, ink: Pt[][][], [left, top, wide, high]: number[], colour: string) {
  const sizes = ink.map(l => { const xs = l.flat().map(p => p[0]); return l.length ? { from: Math.min(...xs), w: Math.max(6, Math.max(...xs) - Math.min(...xs)) } : { from: 0, w: 22 } }), ys = ink.flat(2).map(p => p[1])
  const y0 = Math.min(...ys), tall = Math.max(30, Math.max(...ys) - y0), total = sizes.reduce((s, z) => s + z.w + 16, -16), k = Math.min(wide / total, high / tall); let at = left + wide / 2 + total * k / 2
  x.strokeStyle = colour; x.lineWidth = Math.max(7, Math.min(20, 9 * k)); x.lineCap = x.lineJoin = 'round'
  ink.forEach((l, i) => { const { from, w } = sizes[i]; at -= w * k; for (const s of l) { x.beginPath(); s.forEach((p, n) => { const a = at + (p[0] - from) * k, b = top + high / 2 + (p[1] - y0 - tall / 2) * k; if (n) x.lineTo(a, b); else x.moveTo(a, b) }); x.stroke() } at -= 16 * k })
}
const board = (w: number, h: number, draw: (x: Ctx) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map }

/** Small signs that somebody listened to her: a board with her name, balloons, a basket, an animal and a cat in her own corner, and a balloon and a basket at the gate of the numbers. */
export function makeKeepsakes(tintOf: (letter: string) => string) {
  const corner = new THREE.Group(), gate = new THREE.Group(), own: { dispose(): void }[] = [], [cx, cz] = CORNER.centre; corner.position.set(cx, 0, cz); gate.position.set(HOME_GATE.centre[0], 0, HOME_GATE.centre[1])
  let was = ''
  const place = (to: THREE.Group, o: THREE.Object3D, [x, z]: number[], tall: number, y = 0, turn = 0) => { const b = new THREE.Box3().setFromObject(o), k = tall / (b.max.y - b.min.y); o.scale.multiplyScalar(k); o.position.set(x, y - b.min.y * k, z); o.rotation.y = turn; o.traverse(m => { m.castShadow = true }); to.add(o); return o }
  /** A wooden board on two legs. */
  const stand = (to: THREE.Group, map: THREE.Texture, w: number, h: number, [x, y, z]: number[]) => {
    const k = new Kit(); for (const s of [-1, 1]) k.cyl('brown', 0.06, 0.07, y + h / 2, [s * w * 0.42, (y + h / 2) / 2, 0]); k.box('brown', [w + 0.14, h + 0.14, 0.1], [0, y, 0.06], [0, 0, 0], 0.05); paint(k.g, { animated: true }); const wood = fuse(k.g); wood.traverse(o => { if ((o as THREE.Mesh).isMesh) own.push((o as THREE.Mesh).geometry) })
    const geo = new THREE.PlaneGeometry(w, h), m = new THREE.MeshStandardMaterial({ map, roughness: 0.9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25 }), face = new THREE.Mesh(geo, m); face.position.set(0, y, 0.125); own.push(geo, m, map)
    wood.add(face); wood.position.set(x, 0, z); face.castShadow = true; to.add(wood)
  }
  const balloon = (to: THREE.Group, colour: string, [x, y, z]: number[], r: number, from: number, number?: number) => {
    // A number is painted on the balloon itself, three times around it.
    const map = number === undefined ? null : board(1024, 512, c => { c.fillStyle = colour; c.fillRect(0, 0, 1024, 512); c.fillStyle = '#fff'; c.font = '700 210px Rubik'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const u of [0.25, 0.583, 0.917]) c.fillText(String(number), u * 1024, 268) }); if (map) own.push(map)
    const m = new THREE.MeshStandardMaterial({ ...(map ? { map } : { color: colour }), roughness: map ? 0.5 : 0.28 }), g = new THREE.SphereGeometry(r, 28, 20), o = new THREE.Mesh(g, m), s = new THREE.MeshStandardMaterial({ color: '#fffaf0' }), l = new THREE.CylinderGeometry(0.012, 0.012, y - r - from, 6), line = new THREE.Mesh(l, s)
    o.scale.y = 1.16; o.position.set(x, y, z); line.position.set(x, (y - r + from) / 2, z); o.castShadow = true; to.add(o, line); own.push(m, g, s, l); return o
  }
  return {
    corner, gate,
    /** Shows what is known now. Nothing is built again when nothing has changed. */
    show(a: About) {
      const key = JSON.stringify([a.name, a.ink?.flat(2).length, a.color, a.fruit, a.animal, a.cat, a.letter, a.age, a.apples]); if (key === was) return; was = key
      for (const g of [corner, gate]) { for (const o of [...g.children]) { o.removeFromParent(); scrap(o) } } for (const o of own.splice(0)) o.dispose()
      const colour = choiceOf('color', a.color)?.tint
      if (a.name || a.letter) stand(corner, board(768, 256, x => {
        x.fillStyle = '#fffdf7'; x.fillRect(0, 0, 768, 256); x.strokeStyle = colour ?? '#7c4dff'; x.lineWidth = 12; x.beginPath(); x.roundRect(12, 12, 744, 232, 30); x.stroke()
        const area = [40, 44, 688, 168]
        if (a.letter) { x.fillStyle = tintOf(a.letter); const r = a.name ? 66 : 96, mx = a.name ? 104 : 384; for (let i = 0; i < 8; i++) { x.globalAlpha = 0.45; x.beginPath(); x.arc(mx + Math.cos(i * 0.785) * r * 0.85, 128 + Math.sin(i * 0.785) * r * 0.85, r * 0.38, 0, 7); x.fill() } x.globalAlpha = 1; x.beginPath(); x.arc(mx, 128, r * 0.86, 0, 7); x.fill()
          x.fillStyle = '#fff'; x.font = `700 ${r * 1.15}px Rubik`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(a.letter, mx, 132 + r * 0.06); area[0] = 196; area[2] = 532 }
        if (a.name) { if (a.ink?.some(l => l.length)) writeInk(x, a.ink, area, '#5a35d6'); else { x.fillStyle = '#5a35d6'; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 150px Rubik'; x.font = `700 ${Math.floor(Math.min(150, 150 * area[2] / x.measureText(a.name).width))}px Rubik`; x.fillText(a.name, area[0] + area[2] / 2, 136) } }
      }), 2.7, 0.9, [0, 3.35, -2.35])
      if (colour) for (const s of [-1, 1]) for (const [dx, y, r] of [[0, 3.75, 0.27], [0.4, 3.45, 0.23]]) balloon(corner, colour, [s * (3.1 + dx), y, -1.75], r, 2.55)
      const fruit = choiceOf('fruit', a.fruit)?.thing, animal = choiceOf('animal', a.animal)?.thing
      if (fruit) { place(corner, makeThing('sal'), [4.1, 0.5], 0.75); for (const [x, z, y] of [[-0.17, 0.08, 0.5], [0.18, 0.05, 0.5], [0, -0.05, 0.68]]) place(corner, makeThing(fruit), [4.1 + x, 0.5 + z], 0.34, y, x * 3) }
      if (animal) place(corner, makeThing(animal), [-3.75, 1.2], 1, 0.02, 0.35)
      if (a.cat) {
        place(corner, makeThing('chatul'), [-4.95, -1.2], 0.95, 0.02, 0.4); const name = choiceOf('cat', a.cat)?.plain ?? a.cat
        stand(corner, board(384, 128, x => { x.fillStyle = '#fff1cf'; x.fillRect(0, 0, 384, 128); x.fillStyle = '#2b2140'; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 84px Rubik'; x.font = `700 ${Math.floor(Math.min(84, 84 * 340 / x.measureText(name).width))}px Rubik`; x.fillText(name, 192, 70) }), 0.95, 0.32, [-6, 0.62, -1])
      }
      if (a.age) balloon(gate, colour ?? '#7c4dff', [3.1, 2.7, 0.4], 0.52, 0, a.age)
      if (a.apples) { const n = a.apples; place(gate, makeThing('sal'), [4.3, 0.7], 0.8); for (let i = 0; i < n; i++) { const w = i * 2.4, r = i < 6 ? 0.24 : 0.1; place(gate, makeThing('tapuach'), [4.3 + Math.cos(w) * r, 0.7 + Math.sin(w) * r * 0.8], 0.3, i < 6 ? 0.55 : 0.78, w) } }
    },
  }
}
/** A small picture for the bubble in which somebody shows what they remember. */
export const remembered = (topic: string, a: About, pictures: Map<string, string>): { text?: string; picture?: string; tint?: string } => {
  if (topic === 'name') return { text: a.name }; if (topic === 'letter') return { text: a.letter }
  if (topic === 'cat') return { text: choiceOf('cat', a.cat)?.text ?? a.cat }
  const t = topic as keyof typeof CHOICES, c = choiceOf(t, a[t]); return c ? { tint: c.tint, picture: c.thing ? pictures.get(c.thing) : undefined } : { text: a[t] }
}
