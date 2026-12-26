import type { Actor } from '../activities/craft'
import type { Place, Point } from './map'

/** Who comes home to which place when its colour is back. */
const WHO: Record<string, string> = { ב: 'tamar', א: 'ahuva', ל: 'racheli', ח: 'chana', ה: 'neighbour', נ: 'nachman', ק: 'karin', ש: 'gad', ר: 'dan', מ: 'malki', ת: 'yaakov', י: 'chanan', כ: 'savta', ד: 'dan', ג: 'gad', ע: 'malki', פ: 'tamar', ו: 'vered', צ: 'yaakov', ז: 'nachman', ט: 'racheli', ס: 'savta', ץ: 'chanan' }
const OTHERS = ['malki', 'savta', 'chana', 'yaakov', 'karin', 'dan']
export const residentOf = (id: string, i = 0): string => WHO[id] ?? OTHERS[i % OTHERS.length]
export const WHO_NAMES = Object.values(WHO)
const NEAR = 17, FAR = 21, WALK = 1.15
interface Resident { place: Place; /** stands between the eye and her */ hides: boolean; actor: Actor | null; size: number; leaving: boolean; path: Point[]; rest: number; home: [Point, Point]; at: number; greeted: boolean; wave: number }

/** People who live in the coloured places. Only the few nearest to her are there at any moment. */
export class Residents {
  /** Who stands closest to her and is ready to talk. */
  nearest([x, z]: Point, within: number, places: Place[]): { name: string; object: Actor['object'] } | null {
    let best: { name: string; object: Actor['object'] } | null = null
    for (const r of this.here.values()) if (r.actor && !r.leaving && r.size > 0.9) { const p = r.actor.object.position, d = Math.hypot(p.x - x, p.z - z); if (d < within) { within = d; best = { name: residentOf(r.place.id, places.indexOf(r.place)), object: r.actor.object } } }
    return best
  }
  private here = new Map<string, Resident>()
  private think = 0
  constructor(private load: (name: string) => Promise<Actor>, private add: (o: Actor['object']) => void) {}
  /** `most`: how many the device can carry. `quiet`: a lesson or a scene is on, nobody stands in the way. */
  step(dt: number, [x, z]: Point, places: Place[], done: string[], walk: { nearestFree(x: number, z: number): Point; route(a: Point, b: Point): Point[] }, most: number, quiet: boolean, calm: boolean, /** where the camera is */ eye?: { x: number; y: number; z: number }): boolean {
    let moving = false
    if ((this.think -= dt) <= 0) {
      this.think = 0.5
      const far = (p: Place) => Math.hypot(p.stand[0] - x, p.stand[1] - z), want = quiet ? [] : places.filter(p => done.includes(p.id) && far(p) < (this.here.has(p.id) ? FAR : NEAR)).sort((a, b) => far(a) - far(b)).slice(0, most)
      for (const [id, r] of this.here) r.leaving = !want.some(p => p.id === id)
      for (const p of want) if (!this.here.has(p.id)) {
        const name = residentOf(p.id, places.indexOf(p)); if ([...this.here.values()].some(r => residentOf(r.place.id, places.indexOf(r.place)) === name)) continue // nobody is in two places at once
        const a = walk.nearestFree(p.stand[0] - 2.7, p.stand[1] + 0.2), b = walk.nearestFree(p.stand[0] + 2.9, p.stand[1] + 0.5), r: Resident = { place: p, hides: false, actor: null, size: 0, leaving: false, path: [], rest: 2 + Math.random() * 5, home: [a, b], at: 0, greeted: false, wave: 0 }
        this.here.set(p.id, r); void this.load(name).then(actor => { if (this.here.get(p.id) !== r) return; r.actor = actor; actor.object.position.set(a[0], 0, a[1]); actor.object.rotation.set(0, 0, 0); actor.object.scale.setScalar(0.01); actor.object.visible = true; this.add(actor.object); actor.act('idle') }).catch(() => { this.here.delete(p.id) })
      }
    }
    for (const [id, r] of this.here) {
      if (!r.actor) { if (r.leaving) this.here.delete(id); continue }
      const { object: o } = r.actor, p = o.position
      if (eye) {
        const ex = x - eye.x, ez = z - eye.z, k = ((p.x - eye.x) * ex + (p.z - eye.z) * ez) / (ex * ex + ez * ez || 1), off = Math.hypot(eye.x + ex * k - p.x, eye.z + ez * k - p.z), wide = r.hides ? 1.15 : 0.8
        r.hides = k > -0.05 && k < 0.88 && eye.y + (1.2 - eye.y) * k < 2 && (off < wide || k < 0.3)
      }
      r.size += ((r.leaving || r.hides ? 0 : 1) - r.size) * Math.min(1, dt * 5); if (r.leaving && r.size < 0.03) { o.removeFromParent(); this.here.delete(id); continue }
      o.scale.setScalar(Math.max(0.01, r.size)); r.actor.update(dt)
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), face = (to: number, k: number) => { o.rotation.y += Math.atan2(Math.sin(to - o.rotation.y), Math.cos(to - o.rotation.y)) * Math.min(1, dt * k) }
      if (d > 8) r.greeted = false
      if (d < 4.6 && !r.greeted) { r.greeted = true; r.wave = 2.3; r.path = []; r.actor.act('cheer') }
      if (r.wave > 0) { face(Math.atan2(dx, dz), 8); if ((r.wave -= dt) <= 0) { r.actor.act('idle'); r.rest = 4 } moving = true; continue }
      const to = r.path[0]
      if (to) {
        const ax = to[0] - p.x, az = to[1] - p.z, left = Math.hypot(ax, az), step = WALK * dt; moving = true
        if (left <= step) { p.x = to[0]; p.z = to[1]; r.path.shift(); if (!r.path.length) { r.actor.act('idle'); r.rest = 4 + Math.random() * 6 } } else { p.x += ax / left * step; p.z += az / left * step; face(Math.atan2(ax, az), 7) }
      } else if (d < 4.6) face(Math.atan2(dx, dz), 4)
      else { face(0, 2); if ((r.rest -= dt) < 0 && !calm) { r.at = 1 - r.at; r.path = walk.route([p.x, p.z], r.home[r.at]); if (r.path.length) r.actor.act('walk'); else r.rest = 5 } }
    }
    return moving
  }
}
