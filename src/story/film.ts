import * as THREE from 'three'
import { craft, ease, Left, type Setting } from '../activities/craft'
import type { Line } from '../audio/voice'
import type { Breeze } from '../world/breeze'
import { paintAll } from '../world/colour'
import type { Daylight } from '../world/daylight'
import type { Lanterns } from '../world/lanterns'
import type { Life } from '../world/life'
import { PLACES, type Place } from '../world/map'
import { makeLetter } from '../world/things'
import type { View } from '../world/view'
import type { Chapter } from './chapters'

type P = [number, number, number]
/** Everything a scene may move, besides what every lesson has. */
export interface Stage { view: View; breeze: Breeze; lanterns: Lanterns; life: Life; daylight: Daylight; /** reduced motion: the camera stands still, nothing flies about */ calm: boolean; /** letters that have their colour */ done: string[]; /** puts her and Gabi somewhere */ put(x: number, z: number): void }
const mid = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/** Plays one part of the story. It can be left at any moment; whatever was changed for it is put back. */
export async function playChapter(l: Setting, s: Stage, id: Chapter): Promise<boolean> {
  const { screen, voice, world, signal } = l, c = craft(l), { view, breeze, lanterns, life, daylight, calm } = s, hour = daylight.goal
  const film = view.film = { pos: new THREE.Vector3(), look: new THREE.Vector3(), k: 1, wide: true }
  /** The camera travels from one place to another while it looks at something. */
  const shot = (ms: number, from: P, to: P, look: P, look2: P = look) => { let live = true; void c.move(ms, k => { if (!live) return; const e = calm ? 1 : ease(k); film.pos.set(...mid(from, to, e)); film.look.set(...mid(look, look2, e)) }); film.pos.set(...(calm ? to : from)); film.look.set(...(calm ? look2 : look)); stop = () => { live = false } }
  let stop = () => {}
  const cut = (ms: number, from: P, to: P, look: P, look2?: P) => { stop(); shot(ms, from, to, look, look2) }
  /** At least this long, and as long as the words take. */
  const tell = async (ms: number, ...lines: Line[]) => { await Promise.all([c.say(lines), c.wait(ms)]); c.check() }
  const wind = (x: number, y: number, z: number) => breeze.goal.set(x, y, z)
  const near = world.camera.aspect < 1 ? 0.62 : 1 // on a narrow screen they stand closer together
  const crowd = async (who: [string, number, number, number][]) => { const all = await Promise.all(who.map(([n, x, z, from]) => c.person(n, x * near, z, from).catch(e => { if (e instanceof Left) throw e; return null }))); c.check(); return all.filter(a => !!a) }
  const NEIGHBOURS: [string, number, number, number][] = [['chana', -2.5, 0.2, -4], ['chanan', 2.6, 0.1, 4], ['hadassa', -4, -0.9, -4], ['neighbour', 4.1, -0.8, 4]]
  const scenes: Record<Chapter, () => Promise<void>> = {
    async s_start() {
      paintAll(1); daylight.goal = 0; daylight.move(0, true); s.put(0, 1); breeze.here = 0; breeze.object.scale.setScalar(0.001); wind(-7, 5, -3)
      cut(9000, [-13, 13, 24], [9, 9, 19], [-1, 1.5, -5], [0.5, 1.8, -4]); await c.wait(900); await tell(5600, 'wind_0a')
      breeze.here = 1.25; wind(-3.2, 2.7, 0.6); cut(7000, [-1.2, 3.1, 6.6], [-0.6, 2.8, 5.4], [-2.6, 2.4, 0]); if (!calm) c.every((_, t) => { if (breeze.here && !blown) wind(-2.9 + Math.sin(t * 2.1) * 0.9, 2.55 + Math.sin(t * 4.2) * 0.35, 0.6 + Math.cos(t * 2.1) * 0.6) })
      let blown = false; await tell(4600, 'wind_0b')
      blown = true; wind(-1.6, 2.6, 1.2); const puff = c.move(900, k => { breeze.puff = k }); await puff; c.check()
      // the letters rise, turn in the wind and fly off, and the paint goes with them
      const letters = PLACES.slice(0, 14).map((p, i) => { const o = makeLetter(p.id, p.tint), a = i * 2.4; c.add(o); o.scale.setScalar(0.5); o.position.set(Math.cos(a) * (1.8 + i * 0.35), 0.8, -2.2 + Math.sin(a) * (1.6 + i * 0.2)); return { o, a, r: 1.8 + i * 0.35 } })
      cut(6500, [-1, 5.2, 15], [1, 8.4, 21], [0, 2.4, -2], [0, 4, -5]); life.burst(-1, 1.5, 0, '#a9dcff', 2.4)
      void c.move(5200, k => letters.forEach(({ o, a, r }, i) => { const e = Math.max(0, k * 1.35 - i * 0.022), q = a + e * (calm ? 0 : 7), f = r * (1 + e * 1.6); o.position.set(Math.cos(q) * f + e * e * 16, 0.8 + e * 9 + e * e * 5, -2.2 + Math.sin(q) * f * 0.7 - e * 6); o.rotation.set(e * 3, e * 6, 0); o.scale.setScalar(0.5 * Math.max(0.001, 1 - e * 0.75)) }))
      void c.move(4200, k => paintAll(1 - k)); await tell(5000, 'wind_0c'); paintAll(0)
      breeze.puff = 0; breeze.sad = true; wind(-2.4, 2.5, 1.4); cut(3200, [-0.8, 2.6, 6.2], [-1.1, 2.6, 5.6], [-2.4, 2.2, 1]); await c.wait(1700); wind(-11, 4.5, -6); breeze.here = 0; await c.wait(1300)
      cut(5200, [1.6, 2.9, 7.6], [0.4, 3.1, 8.2], [0.5, 1.2, 0]); world.pose('cheer'); await tell(3800, 'say_hello')
    },
    async s_lanterns() {
      const lit = [...s.done]; s.put(0, 1.4); lanterns.object.visible = false; breeze.here = 1; breeze.object.position.set(-5.7, 1.3, 2.9); let peek = true; c.every((_, t) => { if (peek) wind(-5.55, calm ? 3 : 2.35 + Math.sin(t * 2) * 0.85, 2.9) })
      cut(5200, [-1.4, 2.7, 9], [-2.8, 2.4, 7.4], [-4.6, 1.5, 3]); await c.wait(500); await tell(3600, 'wind_1a')
      peek = false; wind(-8, 4.4, -5); await c.wait(700); breeze.here = 0; daylight.goal = 2
      lanterns.show([], true); lanterns.object.visible = true; void c.move(1500, k => { lanterns.object.position.y = -7 * (1 - ease(k)) }).then(() => { lanterns.object.position.y = 0 })
      cut(5200, [5.5, 4.6, 7.4], [0.4, 4.7, 8.2], [1.5, 4.4, -4], [0, 4.7, -5]); await tell(4400, 'wind_1b')
      let n = 0; for (const letter of lit) { lanterns.show(lit.slice(0, ++n)); const at = lanterns.spot(letter); life.burst(at.x, at.y - 0.4, at.z, '#ffd27a', 0.35); voice.chime(n % 6); await c.wait(Math.max(160, 620 - lit.length * 30)) }
      await tell(3200, 'wind_1c')
    },
    async s_sorry() {
      s.put(0, 1); breeze.object.position.set(-9, 4, -4); breeze.here = 1.15; wind(-2, 2.2, 1.5); cut(3600, [0.6, 3, 8.4], [-0.6, 2.7, 6.9], [-0.7, 1.7, 0.6]); await c.wait(1800)
      void c.move(700, k => { breeze.puff = k }).then(() => { breeze.puff = 0; life.burst(-1.6, 2.1, 2, '#ff9fc4', 0.9) }); await tell(3400, 'wind_2a')
      cut(5200, [-1.3, 2.6, 5.6], [-1.5, 2.5, 5], [-1.9, 2, 1]); wind(-2.1, 1.85, 1.6); breeze.sad = true; await tell(3600, 'wind_2b')
      cut(5200, [2.2, 2.6, 7.4], [1.2, 2.6, 7], [0, 1.4, 0.8]); breeze.sad = false; wind(-1.3, 2.1, 1.7); world.pose('cheer'); await tell(3600, 'wind_2c')
      life.burst(-0.4, 1.8, 1.4, '#ff5fa2', 1.1); voice.chime(5); if (!calm) await c.move(2600, k => wind(Math.sin(k * 9.4 - 1) * 1.7, 2 + Math.sin(k * 6) * 0.5, 1 + Math.cos(k * 9.4 - 1) * 1.7)); else await c.wait(900)
    },
    async s_kites() {
      s.put(0, 1); breeze.here = 1.15; wind(1.7, 2.3, 1.4); cut(3800, [0.3, 2.9, 8.2], [0.8, 2.7, 6.6], [0.8, 1.7, 0.8]); await tell(3200, 'wind_3a')
      wind(2.6, 4.5, -1.5); await c.move(700, k => { breeze.puff = k }); life.kites(true); life.burst(2, 5, -3, '#ffc93c', 1.6); cut(6800, [0, 2.6, 8], [0, 3.6, 5.5], [0, 3, -4], [0.6, 11.5, -20]); world.pose('cheer'); setTimeout(() => { breeze.puff = 0 }, 900); await tell(5200, 'wind_3b')
    },
    async s_thanks() {
      s.put(0, 1.6); breeze.here = 1; wind(-1.5, 2.8, 1.2); cut(5000, [-4, 4.4, 11], [0, 3.2, 9.4], [0, 1.4, 0]); const all = await crowd(NEIGHBOURS); await tell(3400, 'wind_4a')
      for (const a of all) a.act('cheer'); world.pose('cheer'); life.burst(0, 1.6, 0.6, '#19b5a5', 1.5); voice.chime(5); await c.wait(1500)
      cut(5000, [0, 3.6, 8.4], [0, 4.2, 6.4], [0, 2.4, -1], [0, 5, -5]); wind(-0.6, 4.4, -2.6); await tell(3800, 'wind_4b')
    },
    async s_party() {
      s.put(0, 1.4); breeze.here = 1.1; wind(-1.6, 2.9, 1.2); daylight.goal = 3; lanterns.object.visible = true; lanterns.show(PLACES.map(p => p.id)); life.kites(true)
      cut(8000, [-9, 7.5, 17], [0, 4.8, 11], [0, 3, -5]); const all = crowd([...NEIGHBOURS, ['tamar', -1.4, -1.5, -5], ['savta', 1.5, -1.5, 5]]); await tell(6200, 'wind_5a'); const people = await all
      for (const [i, letter] of PLACES.map(p => p.id).entries()) { const at = lanterns.spot(letter); if (i % 5 === 0) life.burst(at.x, at.y, at.z, '#ffd27a', 0.8); voice.chime(i % 6); await c.wait(90) }
      void c.move(3500, k => { life.rise.value = k }); for (const a of people) a.act('cheer'); world.pose('cheer')
      let a0 = -0.5; stop(); if (calm) { film.pos.set(0, 3.4, 9.4); film.look.set(0, 2, -1) } else { let on = true; c.every(dt => { if (!on) return; a0 += dt * 0.13; film.pos.set(Math.sin(a0) * 9, 3.3, Math.cos(a0) * 9); film.look.set(0, 2.1, -0.4) }); stop = () => { on = false } }
      if (!calm) c.every((_, t) => { people.forEach((p, i) => { p.object.position.y = Math.max(0, Math.sin(t * 5 + i)) * 0.13 }) }); wind(-1.2, 2.2, 2); await tell(4600, 'wind_5b'); life.burst(0, 2, 1, '#ff5fa2', 2); await tell(4600, 'wind_5c')
      wind(0, 6.6, -3); cut(8000, [0, 3, 9.4], [0, 4.6, 7.4], [0, 2.6, -3], [0, 9.6, -16]); life.burst(0, 4, -3, '#ffc93c', 2.4); await c.wait(6500); for (const p of people) p.object.position.y = 0
    },
    async s_market() {
      const [x, z] = l.at; breeze.here = 1.1; breeze.object.position.set(x - 5, 4, z - 1); wind(x - 1.4, 2.2, z + 0.9); cut(4600, [x - 3, 3.8, z + 9], [x + 0.8, 3, z + 7.6], [x, 1.5, z - 0.6]); world.pose('cheer'); life.burst(x, 1.6, z, '#ffc93c', 1.8); await tell(3000, 'wind_6a')
      cut(5200, [x - 0.8, 2.5, z + 5.2], [x - 1, 2.4, z + 4.4], [x - 1.2, 1.9, z + 0.4]); await tell(3600, 'wind_6b'); breeze.puff = 1; await c.wait(500); life.burst(x - 1, 2.2, z + 1, '#19b5a5', 1.6); breeze.puff = 0; await c.wait(1200)
    },
  }
  screen.film(true); voice.music(true)
  try { world.pose('idle'); await scenes[id](); c.check(); return true }
  catch (e) { if (e instanceof Left || signal.aborted) return false; throw e }
  finally {
    stop(); c.strike(); paintAll(0); breeze.puff = 0; breeze.sad = false; lanterns.object.position.y = 0; life.rise.value = 0; voice.music(false); screen.film(false)
    daylight.goal = id === 's_party' ? 3 : id === 's_start' ? 0 : hour; if (view.film === film) view.film = null
  }
}

/** A place has its colour back: a short flight around it, and its lantern lights up. */
export async function playColour(l: Setting, s: Stage, place: Place, hang: boolean): Promise<void> {
  const { screen, voice, world, signal } = l, c = craft(l), { view, lanterns, life, calm } = s, [x, z] = place.centre, film = view.film = { pos: new THREE.Vector3(), look: new THREE.Vector3(), k: 0 }, start = view.film.pos
  screen.film(true)
  try {
    world.pose('cheer'); life.burst(x, 1, z, place.tint, 1.7); voice.chime(4)
    const side = Math.abs(x) > 16 ? -Math.sign(x) : 1, from: P = [x - side * 2, 3.2, place.stand[1] + 8.2], to: P = [x + side * 4.5, 4.6, place.stand[1] + 7]
    start.set(...(calm ? to : from)); film.look.set(x, 1.6, z)
    await c.move(3300, k => { film.k = calm ? 1 : Math.min(1, ease(Math.min(1, k * 2.6))); if (!calm) film.pos.set(...mid(from, to, ease(k))) }); c.check()
    if (hang) {
      const at = lanterns.spot(place.id); film.k = 1; film.pos.set(at.x + 0.5, at.y - 0.25, at.z + 3.4); film.look.set(at.x, at.y - 0.4, at.z); await c.wait(450)
      lanterns.show(s.done); life.burst(at.x, at.y - 0.4, at.z, '#ffd27a', 0.55); voice.chime(5); await c.wait(1700)
    }
  } catch (e) { if (!(e instanceof Left) && !signal.aborted) throw e } finally { c.strike(); lanterns.show(s.done); screen.film(false); if (view.film === film) view.film = null }
}
