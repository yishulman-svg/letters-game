import * as THREE from 'three'
import { LETTERS } from '../content/letters'
import type { Voice } from '../audio/voice'
import { clusters } from '../learning/hebrew'
import { pickChoices } from '../learning/choices'
import { answer, dayKey, isMastered, newItem } from '../learning/mastery'
import type { Progress } from '../learning/store'
import type { Screen } from '../ui/screen'
import type { Place, Point } from '../world/map'
import { makeLetter, makeThing } from '../world/things'
import { FINALS, huntRound, KEYS, pieceSound, soundOf, sylText, textOf, wordsToBuild, wordTiles } from './plan'
import { SCENES, WORD_PEOPLE, WORD_THINGS } from './stories'

export interface Actor { object: THREE.Object3D; act(name: string): void; update(dt: number): void }
export interface World {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera
  ticks: Set<(dt: number, t: number) => void>
  load(name: string): Promise<Actor>
  /** her pose while she is busy; null = normal */
  pose(name: string, faceTo?: Point): void
  gabiAt(p: Point): void
}
export interface Lesson { place: Place; world: World; voice: Voice; screen: Screen; progress: Progress; save(): void; signal: AbortSignal; coloured(): void }

const FRONT = new THREE.Vector3(0, 0, 1), toEye = new THREE.Vector3()
class Left extends Error {}
const ease = (k: number) => k * k * (3 - 2 * k)
const bounce = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2
const praise = () => `yes_${1 + Math.floor(Math.random() * 4)}`

/** One letter place: story, writing, sound hunt, reading. Ends quietly if she leaves. */
export async function playPlace(l: Lesson): Promise<boolean> {
  const { place, world, voice, screen, progress, signal } = l
  const id = place.id, key = KEYS[id], syl = soundOf(id), isEnd = id === 'ץ', today = dayKey(new Date()), [sx, sz] = place.stand
  const known = [...new Set([...progress.done, id])], solid = LETTERS.map(x => x.id).filter(x => progress.items[x] && isMastered(progress.items[x]))
  const props: THREE.Object3D[] = [], ticks: ((dt: number, t: number) => void)[] = []
  const add = (o: THREE.Object3D, to: THREE.Object3D = world.scene) => { props.push(o); to.add(o); return o }
  const every = (f: (dt: number, t: number) => void) => { ticks.push(f); world.ticks.add(f) }
  const check = () => { if (signal.aborted) throw new Left() }
  const wait = async (ms: number) => { await new Promise<void>(r => { const t = setTimeout(r, ms); signal.addEventListener('abort', () => { clearTimeout(t); r() }, { once: true }) }); check() }
  const say = async (ids: string[], at?: [number, () => void]) => { await voice.say(ids, { signal, at }); check() }
  const move = (ms: number, f: (k: number) => void) => new Promise<void>(done => {
    if (signal.aborted) return done()
    let n = 0
    const tick = (dt: number) => { n = Math.min(1, n + dt * 1000 / ms); f(n); if (n === 1) { world.ticks.delete(tick); done() } }
    ticks.push(tick); world.ticks.add(tick); signal.addEventListener('abort', () => done(), { once: true })
  })
  const learn = (item: string, ok: boolean) => { progress.items[item] = answer(progress.items[item] ?? newItem(item), ok, today); l.save() }
  const person = async (name: string, x: number, z: number, from = 0) => {
    const a = await world.load(name); check()
    add(a.object); every(dt => a.update(dt)); a.object.position.set(sx + x + from, 0, sz + z); a.object.rotation.set(0, 0, 0); a.object.visible = true
    if (from) { a.act('walk'); a.object.rotation.y = from > 0 ? -Math.PI / 2 : Math.PI / 2; void move(Math.abs(from) * 750, k => { a.object.position.x = sx + x + from * (1 - k) }).then(() => { a.object.rotation.y = 0; a.act('idle') }) } else a.act('idle')
    return a
  }
  const thing = (name: string, size: number, x: number, y: number, z: number) => { const o = makeThing(name); o.scale.setScalar(size); o.position.set(sx + x, y, sz + z); return add(o) }
  /** The story's object floats up and turns into the letter. */
  const morph = async (o: THREE.Object3D, hide = true) => {
    const from = o.position.clone(), size = o.scale.x, up = new THREE.Vector3(sx, 3.75, sz - 0.5), letter = makeLetter(id, place.tint)
    letter.scale.setScalar(0.001); letter.position.copy(up); add(letter)
    if (hide) await move(800, k => { o.position.lerpVectors(from, up, ease(k)); o.rotation.y = ease(k) * 6.283; o.scale.setScalar(size * (1 - 0.85 * k * k)) })
    o.visible = !hide; voice.chime(3)
    void move(700, k => { letter.scale.setScalar(Math.max(0.001, bounce(k))); letter.rotation.y = (1 - ease(k)) * -3 })
    every((_, t) => { letter.position.y = 3.75 + Math.sin(t * 2) * 0.06; letter.rotation.z = Math.sin(t * 1.4) * 0.05 })
  }

  async function story() {
    screen.activity('story')
    const line = textOf(`story_${key}`), turn = line.indexOf(':') / line.length
    let change = () => {}
    if (id === 'ב') {
      const b = thing('balon', 0.7, 1.5, 1.1, 0.3); every((_, t) => { if (b.visible) b.rotation.z = Math.sin(t * 1.7) * 0.1 })
      void move(4500, k => { b.position.y = 1.1 + ease(k) * 1.6 }); change = () => void morph(b)
    } else if (id === 'א') {
      const [a, d] = [await person('ahuva', 1.65, 0.3, 2.2), thing('door', 0.95, -1.5, 1.05, -0.5)]
      setTimeout(() => void move(900, k => { d.rotation.y = -ease(k) * 1.1 }), 3000); change = () => { a.act('cheer'); void morph(d) }
    } else if (id === 'ל') {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.3, 40), new THREE.MeshStandardMaterial({ color: '#8a5230', roughness: 0.8 })); s.position.set(sx + 1.5, 0.15, sz + 0.2); s.castShadow = s.receiveShadow = true; add(s)
      const a = thing('lavi', 0.95, 3, 0.95, 0.2); let sing = 0
      void move(1500, k => { a.position.x = sx + 3 - 1.5 * k; a.position.y = 0.95 + 0.32 * ease(k) + Math.abs(Math.sin(k * 9.42)) * 0.35 })
      every((_, t) => { a.rotation.z = Math.sin(t * (sing ? 7 : 2)) * (sing ? 0.14 : 0.03) })
      change = () => { sing = 1; const n = thing('lapid', 0.6, 1.5, 2.4, 0.4); void morph(n) }
    } else if (id === 'ח') {
      const a = await person('chana', 1.65, 0.2), b = await person('chanan', -1.7, 0.2), c = thing('cards', 0.5, 0.75, 1.2, 1.1)
      a.object.rotation.y = -0.4; b.object.rotation.y = 0.4; setTimeout(() => { if (!signal.aborted) a.act('pick') }, 2600); change = () => { a.act('cheer'); b.act('cheer'); void morph(c) }
    } else if (id === 'ה') {
      const a = await person('hadassa', 1.65, 0.2, 2), b = await person('neighbour', -1.7, 0.1, -2), c = thing('basket', 0.5, 0.75, 0.75, 1), d = thing('basket', 0.42, -0.85, 0.65, 0.9)
      change = () => { b.act('cheer'); a.act('cheer'); d.visible = true; void morph(c) }
    } else {
      const turn = await SCENES[id]({ person, thing, every, move }); check()
      change = () => { turn.also?.(); void morph(turn.into) }
    }
    world.pose('idle')
    await say([`story_${key}`], [turn, change]); await wait(300); world.pose('cheer'); await say([syl, `name_${key}`]); await wait(400)
  }

  async function write() {
    screen.activity('trace'); void voice.say(['say_trace'], { signal })
    for (const guided of [true, false]) {
      await screen.trace(id, guided, signal, n => voice.chime(n), () => void voice.say(['say_trace'], { signal })); check()
      await say([syl])
    }
    const last = FINALS[id]
    if (last) { // the shape it takes at the end of a word
      void voice.say(['say_final', last.name], { signal })
      await screen.trace(last.shape, true, signal, n => voice.chime(n), () => void voice.say(['say_trace'], { signal })); check()
      await say([last.name])
    }
    screen.clear(); world.pose('cheer'); await say([praise()])
  }

  async function hunt() {
    screen.activity('hunt'); world.pose('idle'); world.gabiAt([sx - 1.6, sz + 0.1])
    const cam = world.camera, group = new THREE.Group(), D = 5; cam.add(group); props.push(group)
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: '#fff6ea', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, fog: false })); veil.position.z = -D - 0.8; group.add(veil)
    const items = huntRound(id).map(t => {
      const g = new THREE.Group(), o = makeThing(t.id), disc = new THREE.Mesh(new THREE.CircleGeometry(1.28, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, toneMapped: false, fog: false })), ring = new THREE.Mesh(new THREE.RingGeometry(1.24, 1.38, 48), new THREE.MeshBasicMaterial({ color: '#d9cfe8', toneMapped: false, fog: false }))
      disc.position.z = -1.2; ring.position.z = -1.19; o.rotation.set(0.08, -0.28, 0); o.traverse(m => { m.castShadow = m.receiveShadow = false }); g.add(disc, ring, o); g.userData.thing = t.id; group.add(g)
      return { ...t, g, o, ring, found: false, gone: false, hop: 0, shake: 0, size: 1 }
    })
    every((dt, t) => {
      const h = 2 * D * Math.tan(cam.fov * Math.PI / 360), w = h * cam.aspect, cols = cam.aspect < 1 ? 2 : 3, rows = 6 / cols, top = h * 0.125, bottom = h * 0.17
      const cw = w * 0.96 / cols, ch = (h - top - bottom) / rows, s = Math.min(cw, ch) * 0.34
      items.forEach((x, i) => {
        x.hop = Math.max(0, x.hop - dt * 1.4); x.shake = Math.max(0, x.shake - dt * 1.6); x.size += ((x.gone ? 0 : 1) - x.size) * Math.min(1, dt * 6); x.g.visible = x.size > 0.03
        x.g.position.set(((i % cols) - (cols - 1) / 2) * -cw + Math.sin(x.shake * 25) * 0.07 * x.shake, h / 2 - top - ch * (Math.floor(i / cols) + 0.5), -D); x.g.quaternion.setFromUnitVectors(FRONT, toEye.copy(x.g.position).negate().normalize()); x.g.scale.setScalar(s * x.size * (1 + 0.12 * Math.sin(x.hop * Math.PI)))
        x.o.position.y = Math.abs(Math.sin(x.hop * 6.28)) * 0.2; x.o.rotation.y = -0.28 + Math.sin(t * 0.9 + i) * 0.14
      })
    })
    let tap: ((x: typeof items[0]) => void) | null = null
    const ray = new THREE.Raycaster(), canvas = document.querySelector<HTMLCanvasElement>('#scene')!
    const press = (e: PointerEvent) => {
      if (!e.isPrimary || !tap) return
      ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam)
      for (const hit of ray.intersectObjects(items.filter(x => !x.gone && !x.found).map(x => x.g), true)) { let o: THREE.Object3D | null = hit.object; while (o && !o.userData.thing) o = o.parent; const x = items.find(i => i.g === o); if (x) { const f = tap; tap = null; f(x); return } }
    }
    canvas.addEventListener('pointerdown', press); signal.addEventListener('abort', () => { canvas.removeEventListener('pointerdown', press); tap?.(items[0]) }, { once: true })
    const next = () => new Promise<typeof items[0]>(r => { tap = r })
    const ask = [isEnd ? 'say_hunt_end' : 'say_hunt', syl]; let clean = true, left = 3
    // First every thing says its name; an early tap is welcome and simply cuts this short.
    let first: typeof items[0] | null = null, picked = next().then(x => { first = x; voice.hush(); return x })
    void voice.say(ask, { signal }).then(async () => { for (const x of items) { if (first || signal.aborted) return; x.hop = 1; await voice.say([`obj_${x.id}`], { signal }) } if (!first && !signal.aborted) await voice.say(ask, { signal }) })
    while (left) {
      const x = await picked; check()
      if (x.letter === id) {
        x.found = true; x.hop = 1; (x.ring.material as THREE.MeshBasicMaterial).color.set(place.tint); x.ring.scale.setScalar(1.06); voice.chime(3 - left); left--
        picked = left ? next() : picked; const said = voice.say([`obj_${x.id}`, syl], { signal }); if (!left) { await said; check() }
      } else {
        clean = false; x.shake = 1; voice.hush(); const gone = x
        picked = next(); void voice.say(isEnd ? [`obj_${x.id}`, 'say_looking', syl] : [`obj_${x.id}`, 'say_chose', soundOf(x.letter), 'say_looking', syl], { signal }); setTimeout(() => { gone.gone = true }, 1500)
      }
    }
    canvas.removeEventListener('pointerdown', press); learn(id, clean); world.pose('cheer'); await say([praise()]); group.removeFromParent()
  }

  async function read() {
    screen.activity('build'); world.pose('idle')
    if (!isEnd) { // ץ never opens a syllable, so its lesson goes straight to words
    const letters = pickChoices({ target: id, known, count: 3, kind: 'sound', solid })
    void voice.say(['say_looking', syl], { signal })
    await screen.syllable(letters, id, sylText(id), signal, { right: () => { voice.chime(2); void voice.say([syl], { signal }) }, wrong: x => void voice.say(['say_chose', soundOf(x), 'say_looking', syl], { signal }) }); check()
    }
    for (const w of wordsToBuild(progress.done, id, progress.items, today)) {
      const pieces = clusters(w.text), line = `word_${w.id}`; let clean = true
      void voice.say(['say_build', line], { signal })
      await screen.build(pieces, wordTiles(w.text, known), signal, {
        right: i => { const s = pieceSound(pieces[i]); if (s) void voice.say([s], { signal }); else { voice.hush(); voice.chime(i) } },
        wrong: () => { clean = false; void voice.say(['say_again', line], { signal }) },
      }); check()
      for (let i = 0; i < pieces.length; i++) { screen.light(i); const s = pieceSound(pieces[i]); if (s) await say([s]); else await wait(350) }
      screen.light(-1); await say([line]); learn(line, clean)
      await alive(w.id, w.text); await say([line, praise()])
    }
    screen.clear()
  }

  /** The word she read comes to life beside her. */
  async function alive(word: string, text: string) {
    screen.word(text); world.pose('cheer'); voice.chime(5)
    const who = WORD_PEOPLE, what = WORD_THINGS
    if (who[word]) { props.filter(p => p.userData.guest).forEach(p => p.removeFromParent()); const a = await person(who[word], 1.75, 0.3, 2.4); a.object.userData.guest = true; void wait(1900).then(() => a.act('cheer'), () => {}) }
    else if (what[word]) { props.filter(p => p.userData.guest).forEach(p => p.removeFromParent()); const o = thing(what[word], 0.01, 1.3, 1.6, 0.6); o.userData.guest = true; every((_, t) => { o.rotation.y = Math.sin(t) * 0.5; o.position.y = 1.6 + Math.sin(t * 2) * 0.08 }); await move(700, k => o.scale.setScalar(Math.max(0.01, bounce(k) * 0.7))) }
    check()
  }
  const strike = () => { for (const p of props.splice(0)) p.removeFromParent(); for (const f of ticks.splice(0)) world.ticks.delete(f) }

  try {
    world.gabiAt([sx - 1.1, sz + 1.5]); screen.tint(place.tint)
    await story(); await write(); strike(); await hunt(); strike(); await read()
    const fresh = !progress.done.includes(id)
    if (fresh) { progress.done.push(id); l.save() }
    strike(); screen.activity(null); world.pose('cheer'); l.coloured()
    return fresh
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e } finally { strike(); screen.activity(null) }
}
