import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { makeThing } from '../world/things'

/** An object as one shape for each colour. Twenty flowers or ten full crates then stay light to draw. The shapes are kept for the next exercise. */
const light = new Map<string, THREE.Group>()
function bulk(thing: string): THREE.Group {
  if (!light.has(thing)) {
    const from = makeThing(thing), by = new Map<THREE.Material, THREE.BufferGeometry[]>(), out = new THREE.Group(); from.updateMatrixWorld(true)
    from.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n); const k = m.material as THREE.Material; by.set(k, [...by.get(k) ?? [], g]) })
    for (const [m, gs] of by) { out.add(new THREE.Mesh(mergeGeometries(gs), m)); gs.forEach(g => g.dispose()) }
    light.set(thing, out)
  }
  return light.get(thing)!.clone()
}

/** Objects in rows of five, close to the eye, that she can touch and move. Everything hangs on the camera, so it looks the same in every stall. */
export interface TraySpec { /** a share of the free part of the screen: left, top, width, height */ at: [number, number, number, number]; cols: number; rows: number; colour: string; /** no board under the objects */ bare?: boolean }
interface Tray extends TraySpec { x: number; y: number; cell: number; board: THREE.Group | null; built: string }
export interface Piece { thing: string; object: THREE.Group; tray: string; slot: number; gone: boolean; hop: number; size: number; x: number; y: number; placed: boolean }
const DEPTH = 5
/** The boards lie a little farther away and are larger by as much, so that objects sit exactly in their squares. */
const BACK = 1.13
const own = <T extends THREE.Mesh>(m: T): T => { m.userData.own = true; return m }
const rounded = (w: number, h: number, r: number) => { const s = new THREE.Shape(), a = w / 2, b = h / 2, k = Math.min(r, a, b); s.moveTo(-a + k, -b); s.lineTo(a - k, -b); s.absarc(a - k, -b + k, k, -Math.PI / 2, 0, false); s.lineTo(a, b - k); s.absarc(a - k, b - k, k, 0, Math.PI / 2, false); s.lineTo(-a + k, b); s.absarc(-a + k, b - k, k, Math.PI / 2, Math.PI, false); s.lineTo(-a, -b + k); s.absarc(-a + k, -b + k, k, Math.PI, Math.PI * 1.5, false); return s }

export class Table {
  readonly pieces: Piece[] = []
  /** what belongs on the tray, for an exercise of putting there */
  goal = 0
  private trays = new Map<string, Tray>()
  private group = new THREE.Group()
  private waiting: { resolve(p: Piece): void; reject(reason: unknown): void } | null = null
  private allowed: (p: Piece) => boolean = () => true
  private age = 1
  private area = { left: 0, top: 84, w: 300, h: 300 }
  /** `floor`: how far down the screen the objects may reach, in pixels. */
  constructor(private camera: THREE.PerspectiveCamera, add: (o: THREE.Object3D, to: THREE.Object3D) => unknown, every: (f: (dt: number, t: number) => void) => void, private floor: () => number, private signal: AbortSignal) {
    add(this.group, camera)
    const veil = own(new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: '#fff6ea', transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false, fog: false }))); veil.position.z = -DEPTH - 0.9; this.group.add(veil)
    every(dt => this.step(dt))
    const canvas = document.querySelector<HTMLCanvasElement>('#scene')!, press = (e: PointerEvent) => { if (e.isPrimary) this.press(e.clientX, e.clientY) }
    canvas.addEventListener('pointerdown', press); this.end = () => { canvas.removeEventListener('pointerdown', press); this.waiting?.reject(signal.reason); this.stop() }
    signal.addEventListener('abort', this.end, { once: true })
  }
  end: () => void
  get visible() { return this.group.visible }
  set visible(on: boolean) { this.group.visible = on }

  clear() { for (const p of this.pieces.splice(0)) p.object.removeFromParent(); for (const t of this.trays.values()) this.drop(t); this.trays.clear() }
  private drop(t: Tray) { t.board?.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } }); t.board?.removeFromParent(); t.board = null }
  tray(id: string, spec: TraySpec) { const old = this.trays.get(id); if (old) this.drop(old); this.trays.set(id, { ...spec, x: 0, y: 0, cell: 1, board: null, built: '' }); this.age = 1 }
  put(thing: string, tray: string, slot: number): Piece {
    const object = new THREE.Group(), o = bulk(thing); o.rotation.set(0.1, -0.22, 0); o.traverse(m => { m.castShadow = m.receiveShadow = false }); object.add(o); this.group.add(object)
    const p: Piece = { thing, object, tray, slot, gone: false, hop: 0, size: 0, x: 0, y: 0, placed: false }; this.pieces.push(p); return p
  }
  in(tray: string) { return this.pieces.filter(p => p.tray === tray && !p.gone).sort((a, b) => a.slot - b.slot) }
  /** The first free place of a tray. */
  free(tray: string) { const used = new Set(this.in(tray).map(p => p.slot)); let i = 0; while (used.has(i)) i++; return i }
  move(p: Piece, tray: string, slot = this.free(tray)) { p.tray = tray; p.slot = slot; p.hop = 1 }
  /** Waits until she touches one of the objects that may be touched. */
  touch(allowed: (p: Piece) => boolean): Promise<Piece> {
    if (this.signal.aborted) return Promise.reject(this.signal.reason)
    this.allowed = allowed
    return new Promise((resolve, reject) => { this.waiting = { resolve, reject } })
  }
  stop() { this.waiting = null }
  /** Where an object is on the screen, in pixels. */
  spot(p: Piece): [number, number] { const k = this.pixel; return [innerWidth / 2 + p.x / k, innerHeight / 2 - p.y / k] }
  private get pixel() { return 2 * DEPTH * Math.tan(this.camera.fov * Math.PI / 360) / innerHeight }
  private press(x: number, y: number) {
    if (!this.waiting || !this.group.visible) return
    let best: Piece | null = null, near = Infinity
    for (const p of this.pieces) if (!p.gone && this.allowed(p)) { const [a, b] = this.spot(p), d = Math.hypot(a - x, b - y), reach = Math.max(26, (this.trays.get(p.tray)?.cell ?? 40) * 0.8); if (d < reach && d < near) { near = d; best = p } }
    if (best) { const f = this.waiting; this.waiting = null; f.resolve(best) }
  }
  private layout() {
    const wide = Math.min(innerWidth - 20, 980), top = innerHeight <= 480 ? 70 : 88; this.area = { left: (innerWidth - wide) / 2, top, w: wide, h: Math.max(90, this.floor() - 12 - top) }
    for (const t of this.trays.values()) {
      const w = t.at[2] * wide, h = t.at[3] * this.area.h; t.cell = Math.min(w / (t.cols + 0.5), h / (t.rows + 0.5), 128); t.x = this.area.left + (t.at[0] + t.at[2] / 2) * wide; t.y = this.area.top + (t.at[1] + t.at[3] / 2) * this.area.h
      const key = `${t.cell.toFixed(1)} ${innerHeight} ${this.camera.fov}`; if (!t.bare && t.built !== key) { t.built = key; this.board(t) }
    }
  }
  private board(t: Tray) {
    this.drop(t); const k = this.pixel, c = t.cell * k, w = (t.cols + 0.36) * c, h = (t.rows + 0.36) * c, g = t.board = new THREE.Group()
    const slab = (sw: number, sh: number, r: number, colour: string, z: number) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(rounded(sw, sh, r), 10), new THREE.MeshBasicMaterial({ color: colour, toneMapped: false, fog: false })); m.position.z = z; g.add(m); return m }
    slab(w * 1.0 + c * 0.1, h + c * 0.1, c * 0.34, '#d8c3a0', 0).position.y = -c * 0.07; slab(w, h, c * 0.3, t.colour, 0.01); slab(w - c * 0.16, h - c * 0.16, c * 0.24, '#fffaf0', 0.02)
    for (let i = 0; i < t.cols * t.rows; i++) { const m = slab(c * 0.88, c * 0.88, c * 0.2, '#f1e6d6', 0.03), [x, y] = this.cell(t, i); m.position.x = x * k; m.position.y = y * k }
    this.group.add(g)
  }
  /** From the middle of the tray, in pixels: rows of five from left to right, the upper one first. */
  private cell(t: Tray, i: number): [number, number] { return [((i % t.cols) - (t.cols - 1) / 2) * t.cell, ((t.rows - 1) / 2 - Math.floor(i / t.cols)) * t.cell] }
  private step(dt: number) {
    if (!this.group.visible) return
    if ((this.age += dt) > 0.2) { this.age = 0; this.layout() }
    const k = this.pixel, soft = 1 - Math.exp(-dt * 9)
    for (const t of this.trays.values()) if (t.board) { t.board.position.set((t.x - innerWidth / 2) * k * BACK, (innerHeight / 2 - t.y) * k * BACK, -DEPTH * BACK); t.board.scale.setScalar(BACK) }
    for (const p of this.pieces) {
      const t = this.trays.get(p.tray)!, [cx, cy] = this.cell(t, p.slot), x = p.gone ? p.x + dt * 2.6 : (t.x - innerWidth / 2 + cx) * k, y = p.gone ? p.y + dt * 3.4 : (innerHeight / 2 - t.y + cy) * k
      if (!p.placed) { p.placed = true; p.x = x; p.y = y }
      if (p.gone) { p.x = x; p.y = y; p.size = Math.max(0, p.size - dt * 0.8) } else { p.x += (x - p.x) * soft; p.y += (y - p.y) * soft; p.size += (1 - p.size) * soft }
      p.hop = Math.max(0, p.hop - dt * 2.2); const up = Math.sin(p.hop * Math.PI), o = p.object
      o.visible = p.size > 0.02; o.position.set(p.x, p.y + up * t.cell * k * 0.22, -DEPTH + up * 0.35); o.scale.setScalar(Math.max(0.001, t.cell * k * 0.43 * p.size * (1 + up * 0.22))); o.rotation.y = up * 0.5
    }
  }
}
