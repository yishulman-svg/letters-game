import * as THREE from 'three'
import type { Point } from './map'
import { cameraLift, type Walk } from './walk'

/** The usual storybook view: low, from the south. Turning, tilting and coming closer start from here. */
export const HOME = { pitch: Math.atan2(3.1, 8.6), dist: Math.hypot(3.1, 8.6) }
const HEAD = 1.2, LIFTED = 1.15, TOP = { pitch: 1.28, dist: 44 }
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** The shortest way round from one angle to another. */
export const shortest = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
export const compassTurned = (yaw: number) => Math.abs(shortest(0, yaw)) > 0.12

export const VILLAGE_VIEW: View['ground'] = { lift: cameraLift, pan: [-22, 22, -16, 74] }
/** Where she looks from: `yaw` 0 looks north and grows to the west, `pitch` is the height, `zoom` the distance. */
export class View {
  yaw = 0; pitch = HOME.pitch; zoom = 1
  top = false; topZoom = 1; focus: Point = [0, 0]
  private now = { x: 0, z: 0, y: 1.9, yaw: 0, pitch: HOME.pitch, dist: HOME.dist, fwd: 1.5 }
  private lift = 0; private lifted = 0; private wait = 0
  /** 0 on the ground, 1 when looking from above */
  high = 0
  /** the land she is in: where a building hides her, and how far the view from above may move */
  ground: { lift: Walk['cameraLift']; pan: [number, number, number, number] } = VILLAGE_VIEW
  /** A scene is played: the camera stands where the film wants it. `k` goes from her own view (0) to the film (1). */
  film: { pos: THREE.Vector3; look: THREE.Vector3; k: number } | null = null
  constructor(private camera: THREE.PerspectiveCamera, private hidden: (from: THREE.Vector3, to: THREE.Vector3) => boolean) {}

  /** A finger moved by this share of the screen. */
  drag(dx: number, dy: number) {
    if (!this.top) { this.yaw -= dx * 4; this.pitch = clamp(this.pitch + dy * 1.8, 0.12, 1.2); return }
    const across = this.topDist * 2 * Math.tan(this.camera.fov * Math.PI / 360), s = Math.sin(this.yaw), c = Math.cos(this.yaw), aspect = this.camera.aspect
    this.pan((-dx * c * aspect - dy * s) * across, (dx * s * aspect - dy * c) * across)
  }
  pan(x: number, z: number) { const [a, b, c, d] = this.ground.pan; this.focus = [clamp(this.focus[0] + x, a, b), clamp(this.focus[1] + z, c, d)] }
  turn(by: number) { this.yaw += by }
  closer(k: number) { if (this.top) this.topZoom = clamp(this.topZoom / k, 0.4, 2); else this.zoom = clamp(this.zoom / k, 0.5, 1.7) }
  home() { this.yaw -= shortest(0, this.yaw); this.yaw = Math.round(this.yaw / (2 * Math.PI)) * 2 * Math.PI; this.pitch = HOME.pitch; this.zoom = 1; this.topZoom = 1 }
  get changed() { return compassTurned(this.yaw) || (!this.top && (Math.abs(this.pitch - HOME.pitch) > 0.12 || Math.abs(this.zoom - 1) > 0.12)) }
  /** What the arrow keys mean on the screen, turned into a direction in the world. */
  toWorld(x: number, z: number): Point { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [x * c + z * s, -x * s + z * c] }
  private get topDist() { return TOP.dist * this.topZoom }

  update(dt: number, [x, z]: Point, o: { far: number; lesson: boolean; aside: number; snap: boolean }) {
    const n = this.now, cam = this.camera, ease = o.snap ? 1 : 1 - Math.exp(-dt * 4), quick = o.snap ? 1 : 1 - Math.exp(-dt * 9)
    let pitch = o.lesson ? HOME.pitch : this.pitch, dist = HOME.dist * o.far * (o.lesson ? 1 : this.zoom)
    if ((this.wait -= dt) <= 0) {
      this.wait = 0.12
      this.lifted = o.lesson || this.top ? 0 : Math.max(this.ground.lift(x, z, this.yaw, pitch, dist), this.hidden(from.set(x, 1.4, z), this.spot(to, x, HEAD, z, this.yaw, pitch, dist)) ? 1 : 0)
    }
    this.lift += (this.lifted - this.lift) * (o.snap ? 1 : 1 - Math.exp(-dt * 3))
    const up = Math.max(LIFTED, pitch); dist *= 1 + 0.18 * this.lift; pitch += (up - pitch) * this.lift
    const steep = clamp((pitch - HOME.pitch) / (LIFTED - HOME.pitch), 0, 1)
    let goal = { x: x + o.aside, z, y: 1.9 - 1.1 * steep, pitch, dist, fwd: 1.5 - 1.3 * steep }
    if (this.top) goal = { x: this.focus[0], z: this.focus[1], y: 0, pitch: TOP.pitch, dist: this.topDist, fwd: 0 }
    this.high += ((this.top ? 1 : 0) - this.high) * ease
    for (const k of ['x', 'z', 'y', 'fwd'] as const) n[k] += (goal[k] - n[k]) * (this.top && this.high > 0.9 ? quick : ease)
    n.pitch += (goal.pitch - n.pitch) * (this.high > 0.1 && this.high < 0.9 ? ease : quick); n.dist += (goal.dist - n.dist) * ease
    n.yaw += o.lesson ? shortest(n.yaw, 0) * ease : (this.yaw - n.yaw) * quick
    if (o.lesson) this.yaw = Math.round(n.yaw / (2 * Math.PI)) * 2 * Math.PI
    this.spot(cam.position, n.x, HEAD * (1 - this.high), n.z, n.yaw, n.pitch, n.dist)
    at.set(n.x - Math.sin(n.yaw) * n.fwd, n.y, n.z - Math.cos(n.yaw) * n.fwd)
    if (this.film) { cam.position.lerp(this.film.pos, this.film.k); at.lerp(this.film.look, this.film.k) }
    cam.lookAt(at)
  }
  private spot(v: THREE.Vector3, x: number, y: number, z: number, yaw: number, pitch: number, dist: number) {
    const back = Math.cos(pitch) * dist
    return v.set(x + Math.sin(yaw) * back, y + Math.sin(pitch) * dist, z + Math.cos(yaw) * back)
  }
  /** the direction she really sees now, for the compass */
  get shownYaw() { return this.now.yaw }
}
const from = new THREE.Vector3(), to = new THREE.Vector3(), at = new THREE.Vector3()

/** One finger turns, two fingers come closer or turn, the wheel comes closer. A short touch without moving is a tap. */
export function touches(el: HTMLElement, view: View, on: { free(): boolean; tap(x: number, y: number): void; turned(): void }) {
  const down = new Map<number, { x: number; y: number; x0: number; y0: number }>()
  let moved = false
  const two = () => { const [a, b] = [...down.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, a: Math.atan2(b.y - a.y, b.x - a.x) } }
  el.addEventListener('pointerdown', e => {
    if (e.button || !on.free()) return
    if (!down.size) moved = false
    down.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); if (down.size > 1) moved = true
    try { el.setPointerCapture(e.pointerId) } catch { /* synthetic pointer */ }
  })
  el.addEventListener('pointermove', e => {
    const p = down.get(e.pointerId); if (!p) return
    if (!on.free()) { down.clear(); return }
    if (!moved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < (e.pointerType === 'mouse' ? 6 : 14)) return
    if (!moved) { moved = true; p.x = e.clientX; p.y = e.clientY; on.turned(); return } // no jump at the start
    if (down.size === 2) {
      const was = two(); p.x = e.clientX; p.y = e.clientY; const now = two()
      view.closer(now.d / was.d); view.turn(shortest(was.a, now.a))
    } else if (down.size === 1) { view.drag((e.clientX - p.x) / innerWidth, (e.clientY - p.y) / innerHeight); p.x = e.clientX; p.y = e.clientY }
  })
  const up = (e: PointerEvent) => { const p = down.get(e.pointerId); if (!p) return; down.delete(e.pointerId); if (e.type === 'pointerup' && !moved && on.free()) on.tap(e.clientX, e.clientY) }
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  el.addEventListener('wheel', e => { e.preventDefault(); if (on.free()) view.closer(Math.exp(-clamp(e.deltaY, -120, 120) * 0.0018)) }, { passive: false })
}
