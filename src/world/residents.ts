import type { Actor } from '../activities/craft'
import type { Place, Point } from './map'

/** Who comes home to which place when its colour is back. */
const WHO: Record<string, string> = { ב: 'tamar', א: 'ahuva', ל: 'racheli', ח: 'chana', ה: 'neighbour', נ: 'nachman', ק: 'karin', ש: 'gad', ר: 'dan', מ: 'malki', ת: 'yaakov', י: 'chanan', כ: 'savta', ד: 'dan', ג: 'gad', ע: 'malki', פ: 'tamar', ו: 'vered', צ: 'yaakov', ז: 'nachman', ט: 'racheli', ס: 'savta', ץ: 'chanan' }
const OTHERS = ['malki', 'savta', 'chana', 'yaakov', 'karin', 'dan']
export const residentOf = (id: string, i = 0): string => WHO[id] ?? OTHERS[i % OTHERS.length]
export const WHO_NAMES = Object.values(WHO)
const NEAR = 17, FAR = 21, STROLL = 1.15, COME = 1.7, GO = 2.1
export interface Ways { nearestFree(x: number, z: number): Point; route(a: Point, b: Point): Point[] }
/** Somebody she can walk to and talk with. */
export interface Neighbour { name: string; object: Actor['object'] }
/** `live`: they come, stroll and go home. `hold`: a film or a journey is on, everybody stays as they are. `clear`: a lesson begins, they walk away to make room. */
export type Mode = 'live' | 'hold' | 'clear'
interface Resident { place: Place; name: string; actor: Actor | null; /** stands in the world, and is not only expected */ there: boolean; leaving: boolean; path: Point[]; pace: number; rest: number; home: [Point, Point]; at: number; greeted: boolean; wave: number }

const span = (way: Point[], from: Point) => way.reduce(([sum, a], b): [number, Point] => [sum + Math.hypot(b[0] - a[0], b[1] - a[1]), b], [0, from] as [number, Point])[0]
/** How close the way from `a` to `b` passes by `p`. */
const apart = ([x, z]: Point, a: Point, b: Point) => { const dx = b[0] - a[0], dz = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z) }
/** The nearest place, by foot, that she cannot see: people come from there and go there. Never through the middle of the picture when there is another way. */
export function outOfSight(from: Point, her: Point, walk: Ways, seen: (x: number, z: number) => boolean): Point | null {
  let best: Point | null = null, least = Infinity
  for (const r of [4, 7, 10, 14, 18]) {
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, p = walk.nearestFree(from[0] + Math.cos(a) * r, from[1] + Math.sin(a) * r)
      if (seen(...p) || Math.hypot(p[0] - her[0], p[1] - her[1]) < 2.5 || Math.hypot(p[0] - from[0], p[1] - from[1]) > r + 3) continue
      const way = walk.route(from, p), long = span(way, from); if (long >= least || !way.length) continue
      // Close past her is a longer way.
      let near = Infinity, at = from; for (const q of way) { near = Math.min(near, apart(her, at, q)); at = q }
      const cost = long + (near < 1.4 ? 7 : 0); if (cost < least) { least = cost; best = p }
    }
    if (best && least < r + 7) return best
  }
  return best
}

/** People who live in the coloured places. Only the few nearest to her are there at any moment.
 *  Nobody appears or disappears before her eyes: they come and go on foot, from where she does not look. */
export class Residents {
  private here = new Map<string, Resident>()
  /** People of a lesson that is over, on their way out. */
  private guests = new Map<Actor['object'], { actor: Actor; path: Point[]; wait: number }>()
  private think = 0
  /** until when a curtain hides everything, by the clock: pictures may come slowly just then */
  private covered = 0
  constructor(private load: (name: string) => Promise<Actor>, private add: (o: Actor['object']) => void, private inView: (x: number, z: number) => boolean) {}
  private seen = (x: number, z: number) => performance.now() > this.covered && this.inView(x, z)

  /** Everybody who stands there now and can be spoken to. */
  get all(): Neighbour[] { return [...this.here.values()].filter(r => r.there && !r.leaving).map(r => ({ name: r.name, object: r.actor!.object })) }
  /** Who stands closest to her and is ready to talk. */
  nearest([x, z]: Point, within: number): Neighbour | null {
    let best: Neighbour | null = null
    for (const n of this.all) { const p = n.object.position, d = Math.hypot(p.x - x, p.z - z); if (d < within) { within = d; best = n } }
    return best
  }
  private of(object: Actor['object']) { return [...this.here.values()].find(r => r.there && r.actor!.object === object) }
  /** She is coming to talk: they stop and wait for her. */
  await(object: Actor['object']) { const r = this.of(object); if (!r || r.leaving) return; if (r.path.length) { r.path = []; r.actor!.act('idle') } r.rest = 3 }
  /** They turn to her and wave for as long as they speak. */
  greet(object: Actor['object'], seconds: number) { const r = this.of(object); if (!r) return; r.greeted = true; r.path = []; r.wave = seconds; r.actor!.act('cheer') }
  /** A curtain is closed: whoever is there goes at once, and whoever comes may already stand in place. */
  behind(ms = 340) {
    for (const r of this.here.values()) if (r.there) r.actor!.object.removeFromParent()
    for (const o of this.guests.keys()) o.removeFromParent()
    this.here.clear(); this.guests.clear(); this.covered = performance.now() + ms; this.think = 0
  }
  /** Somebody of a lesson is no longer needed. False: they are out of sight already and may simply go. */
  farewell(actor: Actor): boolean {
    const { x, z } = actor.object.position; if (!this.seen(x, z)) return false
    this.guests.set(actor.object, { actor, path: [], wait: 0 }); return true
  }
  /** They are needed again. True: they are still in sight, so they come from where they are. */
  recall(actor: Actor): boolean { return this.guests.delete(actor.object) }

  private walk(a: Actor, path: Point[], pace: number, dt: number): boolean {
    const o = a.object, p = o.position, [to] = path, ax = to[0] - p.x, az = to[1] - p.z, left = Math.hypot(ax, az), step = pace * dt
    if (left <= step) { p.x = to[0]; p.z = to[1]; path.shift() } else { p.x += ax / left * step; p.z += az / left * step; face(o, Math.atan2(ax, az), dt * 7) }
    return !path.length
  }
  /** `most`: how many the device can carry. */
  step(dt: number, [x, z]: Point, places: Place[], done: string[], walk: Ways, most: number, mode: Mode, calm: boolean): boolean {
    let moving = false; const wide = (this.think -= dt) <= 0; if (wide) this.think = 0.5
    if (wide && mode !== 'hold') {
      const far = (p: Place) => Math.hypot(p.stand[0] - x, p.stand[1] - z), want = mode === 'clear' ? [] : places.filter(p => done.includes(p.id) && far(p) < (this.here.has(p.id) ? FAR : NEAR)).sort((a, b) => far(a) - far(b)).slice(0, most)
      for (const [id, r] of this.here) { const go = !want.some(p => p.id === id); if (go !== r.leaving) { r.leaving = go; r.path = []; r.wave = 0; if (r.there) r.actor!.act('idle') } }
      for (const p of want) if (!this.here.has(p.id) && this.here.size <= most) {
        const name = residentOf(p.id, places.indexOf(p)); if ([...this.here.values()].some(r => r.name === name)) continue // nobody is in two places at once
        const a = walk.nearestFree(p.stand[0] - 2.7, p.stand[1] + 0.2), b = walk.nearestFree(p.stand[0] + 2.9, p.stand[1] + 0.5)
        const r: Resident = { place: p, name, actor: null, there: false, leaving: false, path: [], pace: COME, rest: 2 + Math.random() * 5, home: [a, b], at: 0, greeted: false, wave: 0 }
        this.here.set(p.id, r); void this.load(name).then(actor => { r.actor = actor }).catch(() => { if (this.here.get(p.id) === r) this.here.delete(p.id) })
      }
    }
    let searches = 1
    for (const [id, r] of this.here) {
      if (!r.there) {
        if (r.leaving) { this.here.delete(id); continue }
        if (!r.actor || mode !== 'live') continue
        // Already at home if she does not see it; otherwise from round the corner.
        let from: Point | null = this.seen(...r.home[0]) ? this.seen(...r.home[1]) ? null : r.home[1] : r.home[0]
        if (from) r.at = from === r.home[0] ? 0 : 1
        else { if (!wide || !searches--) continue; from = outOfSight(r.home[0], [x, z], walk, this.seen); if (!from) continue; r.path = walk.route(from, r.home[0]); r.pace = COME }
        const { object: o } = r.actor; o.position.set(from[0], 0, from[1]); o.rotation.set(0, r.path.length ? Math.atan2(r.path[0][0] - from[0], r.path[0][1] - from[1]) : 0, 0); o.scale.setScalar(1); o.visible = true
        this.add(o); r.there = true; r.actor.act(r.path.length ? 'walk' : 'idle')
      }
      const a = r.actor!, o = a.object, p = o.position
      if (r.leaving && mode !== 'hold') {
        if (!this.seen(p.x, p.z)) { o.removeFromParent(); this.here.delete(id); continue }
        if (!r.path.length && wide && searches-- > 0) { const to = outOfSight([p.x, p.z], [x, z], walk, this.seen); if (to) { r.path = walk.route([p.x, p.z], to); r.pace = GO; if (r.path.length) a.act('walk') } }
      }
      a.update(dt * (r.path.length ? r.pace / STROLL : 1))
      if (mode === 'hold') { if (r.path.length) { r.path = []; r.rest = 1; a.act('idle') } continue }
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz)
      if (r.leaving) { if (r.path.length) { moving = true; if (this.walk(a, r.path, r.pace, dt)) a.act('idle') } continue }
      if (d > 8) r.greeted = false
      if (d < 4.6 && !r.greeted) { r.greeted = true; r.wave = 2.3; r.path = []; a.act('cheer') }
      if (r.wave > 0) { face(o, Math.atan2(dx, dz), dt * 8); if ((r.wave -= dt) <= 0) { a.act('idle'); r.rest = 4 } moving = true; continue }
      if (r.path.length) { moving = true; if (this.walk(a, r.path, r.pace, dt)) { a.act('idle'); r.rest = 4 + Math.random() * 6 } }
      else if (d < 4.6) face(o, Math.atan2(dx, dz), dt * 4)
      else { face(o, 0, dt * 2); if ((r.rest -= dt) < 0 && !calm) { r.at = 1 - r.at; r.pace = STROLL; r.path = walk.route([p.x, p.z], r.home[r.at]); if (r.path.length) a.act('walk'); else r.rest = 5 } }
    }
    for (const [o, g] of this.guests) {
      const p = o.position; if (!this.seen(p.x, p.z)) { o.removeFromParent(); this.guests.delete(o); continue }
      moving = true; if (!g.path.length && (g.wait -= dt) <= 0) { g.wait = 0.6; const to = outOfSight([p.x, p.z], [x, z], walk, this.seen); if (to) g.path = walk.route([p.x, p.z], to); g.actor.act(g.path.length ? 'walk' : 'idle') }
      g.actor.update(dt * (g.path.length ? GO / STROLL : 1)); if (g.path.length && this.walk(g.actor, g.path, GO, dt)) g.actor.act('idle')
    }
    return moving
  }
}
const face = (o: Actor['object'], to: number, k: number) => { o.rotation.y += Math.atan2(Math.sin(to - o.rotation.y), Math.cos(to - o.rotation.y)) * Math.min(1, k) }
