import * as THREE from 'three'
import type { Backdrop } from '../content/books'
import { flat, Kit } from './kit'
import { paint } from './look'

/** A big book that stands open: a floor page, a back page with a painted picture, and paper things that fold up between them. */
export const PAGE = { wide: 3, deep: 1.7, high: 1.75, y: 0.86 }
type C = CanvasRenderingContext2D
const W = 1024, H = 600
const sky = (c: C, a: string, b: string, d = b) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(0.7, b); g.addColorStop(1, d); c.fillStyle = g; c.fillRect(0, 0, W, H) }
const hill = (c: C, y: number, h: number, waves: number, shift: number, col: string) => { c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8) c.lineTo(x, y - Math.sin(x / W * Math.PI * waves + shift) * h); c.lineTo(W, H); c.closePath(); c.fillStyle = col; c.fill() }
const disc = (c: C, x: number, y: number, r: number, col: string) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill() }
const cloud = (c: C, x: number, y: number, r: number, col: string) => { for (const [a, b, k] of [[-1.1, 0.15, 0.6], [-0.4, -0.25, 0.85], [0.45, -0.1, 0.75], [1.1, 0.2, 0.5]]) disc(c, x + a * r, y + b * r, k * r, col); c.fillRect(x - 1.3 * r, y + 0.1 * r, 2.6 * r, 0.6 * r) }
const flower = (c: C, x: number, y: number, r: number, col: string) => { for (let i = 0; i < 5; i++) disc(c, x + Math.cos(i * 1.257) * r, y + Math.sin(i * 1.257) * r, r * 0.72, col); disc(c, x, y, r * 0.6, '#ffc93c') }
const PICTURES: Record<Backdrop, (c: C) => void> = {
  field(c) { sky(c, '#8fcdf5', '#dff3ff', '#fff1d6'); disc(c, 170, 130, 70, '#ffe28a'); disc(c, 170, 130, 52, '#ffc93c'); cloud(c, 480, 130, 52, '#ffffffdd'); cloud(c, 800, 90, 40, '#ffffffcc'); hill(c, 400, 46, 2.2, 0.4, '#b9dda0'); hill(c, 470, 40, 1.6, 2, '#8fcb7a'); hill(c, 540, 24, 2.4, 4, '#67b45c'); for (let i = 0; i < 16; i++) flower(c, 40 + i * 63, 545 + (i * 37) % 40, 8, ['#ff7fb0', '#fffaf0', '#c7b0ff', '#ff8a1f'][i % 4]) },
  river(c) { PICTURES.field(c); c.beginPath(); c.moveTo(640, 400); c.bezierCurveTo(560, 460, 760, 500, 560, H); c.lineTo(900, H); c.bezierCurveTo(960, 520, 700, 460, 690, 400); c.fillStyle = '#7fc9ee'; c.fill(); c.strokeStyle = '#ffffffaa'; c.lineWidth = 5; for (const y of [450, 500, 555]) { c.beginPath(); c.moveTo(650, y); c.quadraticCurveTo(690, y - 12, 730, y); c.stroke() } },
  sea(c) { sky(c, '#7fc4f2', '#d8f1ff', '#fff3dc'); disc(c, 820, 130, 62, '#ffd35c'); cloud(c, 300, 120, 48, '#ffffffdd'); c.fillStyle = '#4aa8dc'; c.fillRect(0, 330, W, H); for (let r = 0; r < 6; r++) { c.strokeStyle = ['#7cc8ec', '#9ad8f2'][r % 2]; c.lineWidth = 7; c.beginPath(); for (let x = -40; x <= W; x += 80) { c.moveTo(x + r * 26, 365 + r * 42); c.quadraticCurveTo(x + 40 + r * 26, 345 + r * 42, x + 80 + r * 26, 365 + r * 42) } c.stroke() } },
  rain(c) { sky(c, '#7d8fb8', '#b9c8de', '#d9e0e8'); for (const [x, y, r] of [[180, 90, 70], [430, 70, 84], [700, 100, 74], [920, 70, 70]]) cloud(c, x, y, r, '#eef1f8'); hill(c, 480, 34, 2, 1, '#8fb89a'); hill(c, 550, 20, 3, 3, '#6fa37c'); c.strokeStyle = '#eaf6ff'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 70; i++) { const x = (i * 151) % W, y = 180 + (i * 97) % 340; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y + 26); c.stroke() } c.globalAlpha = 1 },
  room(c) { sky(c, '#ffe9cf', '#ffdcb8'); c.fillStyle = '#ffd0a1'; for (let x = 0; x < W; x += 74) c.fillRect(x, 0, 30, 470); c.fillStyle = '#c98f5c'; c.fillRect(0, 470, W, 130); c.fillStyle = '#a8703f'; c.fillRect(0, 462, W, 14)
    c.fillStyle = '#fffaf0'; c.fillRect(372, 70, 280, 260); const g = c.createLinearGradient(0, 85, 0, 315); g.addColorStop(0, '#8fcdf5'); g.addColorStop(1, '#e4f5ff'); c.fillStyle = g; c.fillRect(388, 86, 248, 228); cloud(c, 520, 170, 34, '#ffffff'); c.fillStyle = '#fffaf0'; c.fillRect(505, 80, 12, 240); c.fillRect(382, 194, 260, 12); for (const [x, s] of [[352, 1], [672, -1]]) { c.beginPath(); c.moveTo(x, 50); c.quadraticCurveTo(x + s * 96, 180, x + s * 6, 350); c.lineTo(x - s * 40, 350); c.lineTo(x - s * 40, 50); c.fillStyle = '#ff9fc4'; c.fill() }
    for (const [x, col] of [[120, '#7c4dff'], [850, '#19b5a5']] as const) { c.fillStyle = '#fffaf0'; c.fillRect(x, 130, 130, 110); c.fillStyle = col; c.fillRect(x + 12, 142, 106, 86); flower(c, x + 65, 185, 17, '#fffaf0') } },
  market(c) { sky(c, '#9fd4f7', '#e6f5ff', '#fff0d2'); c.fillStyle = '#ecd2a0'; c.fillRect(0, 200, W, 400); c.fillStyle = '#d9b980'; for (let r = 0; r < 9; r++) for (let x = r % 2 ? -50 : 0; x < W; x += 104) c.fillRect(x, 200 + r * 45, 98, 4), c.fillRect(x, 200 + r * 45, 4, 45)
    for (const x of [90, 430, 770]) { c.fillStyle = '#7b8fd0'; c.beginPath(); c.arc(x + 80, 330, 62, Math.PI, 0); c.lineTo(x + 142, 470); c.lineTo(x + 18, 470); c.fill(); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x + 80, 335, 46, Math.PI, 0); c.lineTo(x + 126, 460); c.lineTo(x + 34, 460); c.fill() }
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#fffaf0' : '#e8604f'; c.beginPath(); c.moveTo(i * 64, 120); c.lineTo(i * 64 + 64, 120); c.lineTo(i * 64 + 64, 210); c.arc(i * 64 + 32, 210, 32, 0, Math.PI); c.fill() } },
  night(c) { sky(c, '#2f3d86', '#7a6fc0', '#ffb98a'); for (let i = 0; i < 46; i++) disc(c, (i * 173) % W, (i * 89) % 300, 1.5 + i % 3, '#fff6d8'); disc(c, 190, 120, 50, '#fff0c0'); disc(c, 214, 106, 46, '#4a55a0'); c.fillStyle = '#6b5a94'; for (const [x, w, h] of [[0, 130, 190], [120, 170, 250], [300, 120, 170], [420, 190, 230], [620, 130, 290], [740, 160, 200], [890, 140, 250]]) { c.fillRect(x, H - h, w, h); disc(c, x + w / 2, H - h, w * 0.3, '#6b5a94') } c.fillStyle = '#ffd98a'; for (let i = 0; i < 26; i++) { const x = 30 + (i * 137) % 960, y = 420 + (i * 61) % 140; c.beginPath(); c.arc(x + 11, y, 11, Math.PI, 0); c.rect(x, y, 22, 22); c.fill() } },
}
/** Strips of paper that stand in front of the picture, so that the page has depth. */
const STRIPS: Record<Backdrop, [string, number, number][]> = { field: [['leaf', 0.3, -0.62], ['lime', 0.17, 0.7]], river: [['leaf', 0.3, -0.62], ['sky', 0.15, 0.7]], sea: [['blue', 0.34, -0.6], ['sky', 0.2, 0.7]], rain: [['green', 0.28, -0.62], ['glass', 0.13, 0.7]], room: [['pink', 0.1, 0.72]], market: [['orange', 0.13, 0.72]], night: [['lilac', 0.12, 0.72]] }

export interface Popup { object: THREE.Group; /** things stand here */ floor: THREE.Group; /** 0 closed, 1 open */ open(k: number): void; /** the page that turns: 0 lies in front, 1 leans at the back */ turn(k: number): void; free(): void }
export function makePopup(place: Backdrop, tint: string): Popup {
  const g = new THREE.Group(), k = new Kit(), { wide, deep, high, y } = PAGE, own: { dispose(): void }[] = []
  k.cyl('wall', 0.62, 0.78, y - 0.12, [0, (y - 0.12) / 2, 0], [0, 0, 0], 40); k.cyl('white', 0.7, 0.7, 0.06, [0, y - 0.11, 0], [0, 0, 0], 40)
  paint(k.g, { animated: true }); g.add(k.g)
  const cover = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.6 }), paper = new THREE.MeshStandardMaterial({ color: '#fff8ea', roughness: 0.95 }), canvas = document.createElement('canvas'); own.push(cover, paper)
  canvas.width = W; canvas.height = H; PICTURES[place](canvas.getContext('2d')!)
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const picture = new THREE.MeshStandardMaterial({ map, roughness: 0.95, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.22 }); own.push(map, picture)
  const slab = (w: number, h: number, d: number, m: THREE.Material, x: number, yy: number, z: number, to: THREE.Object3D) => { const geo = new THREE.BoxGeometry(w, h, d), o = new THREE.Mesh(geo, m); o.position.set(x, yy, z); o.castShadow = o.receiveShadow = true; own.push(geo); to.add(o); return o }
  const floor = new THREE.Group(), spine = new THREE.Group(), back = new THREE.Group(); floor.position.set(0, y, 0); spine.position.set(0, y + 0.02, -deep / 2); g.add(floor, spine); spine.add(back)
  slab(wide + 0.16, 0.05, deep + 0.12, cover, 0, -0.045, 0.02, floor); slab(wide, 0.05, deep, paper, 0, 0, 0, floor)
  slab(wide + 0.16, high + 0.1, 0.05, cover, 0, high / 2 + 0.03, -0.05, back); slab(wide, high, 0.05, paper, 0, high / 2, 0, back)
  const plane = new THREE.PlaneGeometry(wide - 0.1, high - 0.1), wall = new THREE.Mesh(plane, picture); wall.position.set(0, high / 2, 0.028); wall.receiveShadow = true; back.add(wall); own.push(plane)
  const sheet = new THREE.Group(); spine.add(sheet); const leaf = slab(wide - 0.04, high - 0.05, 0.015, paper, 0, high / 2, 0.05, sheet); sheet.visible = false; void leaf
  const strips = STRIPS[place].map(([c, h, z], n) => { const pts: [number, number][] = [[-wide / 2 + 0.05, 0]]; for (let i = 0; i <= 24; i++) pts.push([-wide / 2 + 0.05 + i * (wide - 0.1) / 24, h * (0.72 + 0.28 * Math.sin(i * (n ? 1.57 : 0.8) + n))]); pts.push([wide / 2 - 0.05, 0]); const p = new Kit(); p.add(flat(pts, 0.03), c); paint(p.g, { animated: true }); const s = new THREE.Group(); s.add(p.g); s.position.z = z; floor.add(s); p.g.traverse(o => { if ((o as THREE.Mesh).isMesh) own.push((o as THREE.Mesh).geometry) }); return s })
  return {
    object: g, floor,
    open(q) { back.rotation.x = (1 - q) * Math.PI / 2 - 0.06 * q; strips.forEach((s, i) => { s.rotation.x = (i ? 1 : -1) * (1 - q) * 1.5; s.visible = q > 0.05 }) },
    turn(q) { sheet.visible = q > 0 && q < 1; sheet.rotation.x = (1 - q) * Math.PI / 2 - 0.05 },
    free() { for (const x of own) x.dispose() },
  }
}

/** Small pictures of things, for the covers of the books. They are drawn once by the same painter as the world. */
export function portraits(r: THREE.WebGLRenderer, things: [string, THREE.Object3D][], size = 220): Map<string, string> {
  const out = new Map<string, string>(), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 30), sun = new THREE.DirectionalLight('#fff0d8', 3.4), target = new THREE.WebGLRenderTarget(size * 2, size * 2), was = r.getRenderTarget(), clear = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(), shadows = r.shadowMap.enabled, bright = r.toneMappingExposure
  ;(target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true; target.texture.colorSpace = THREE.SRGBColorSpace
  sun.position.set(-3, 5, 6); scene.add(sun, new THREE.HemisphereLight('#e4eeff', '#ffe2c0', 2)); const big = size * 2, pixels = new Uint8Array(big * big * 4), full = document.createElement('canvas'), canvas = document.createElement('canvas'), c = full.getContext('2d')!, small = canvas.getContext('2d')!; full.width = full.height = big; canvas.width = canvas.height = size
  try {
    r.shadowMap.enabled = false; r.setClearColor('#000000', 0); r.toneMappingExposure = 0.95
    for (const [name, o] of things) {
      const box = new THREE.Box3().setFromObject(o), ball = box.getBoundingSphere(new THREE.Sphere()), d = ball.radius / Math.sin(14 * Math.PI / 180) * 0.92
      scene.add(o); cam.position.set(ball.center.x + d * 0.22, ball.center.y + d * 0.2, ball.center.z + d); cam.lookAt(ball.center); r.setRenderTarget(target); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(target, 0, 0, big, big, pixels); o.removeFromParent()
      const img = c.createImageData(big, big); for (let y = 0; y < big; y++) for (let x = 0; x < big; x++) { const a = ((big - 1 - y) * big + x) * 4, b = (y * big + x) * 4, k = pixels[a + 3] / 255 || 1; for (let i = 0; i < 3; i++) img.data[b + i] = Math.min(255, pixels[a + i] / k); img.data[b + 3] = pixels[a + 3] }
      c.putImageData(img, 0, 0); small.clearRect(0, 0, size, size); small.drawImage(full, 0, 0, size, size); out.set(name, canvas.toDataURL())
    }
  } catch (e) { console.warn('no portraits', e) } finally { r.setRenderTarget(was); r.setClearColor(clear, alpha); r.shadowMap.enabled = shadows; r.toneMappingExposure = bright; target.dispose() }
  return out
}
