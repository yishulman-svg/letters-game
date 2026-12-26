import * as THREE from 'three'
import type { Line, Voice } from '../audio/voice'
import type { Word } from '../content/words'
import { clusters, strip } from '../learning/hebrew'
import { answer, dayKey, newItem } from '../learning/mastery'
import type { Progress } from '../learning/store'
import type { Screen } from '../ui/screen'
import type { Point } from '../world/map'
import { makeThing } from '../world/things'
import { showHow } from '../ui/how'
import { readLetter, type Note } from './penmanship'
import { pieceSound, scriptTiles, wordTiles } from './plan'
import type { Pt } from './strokes'
import { WORD_PEOPLE, WORD_THINGS } from './stories'

export interface Actor { object: THREE.Object3D; act(name: string): void; update(dt: number): void }
export interface World {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera
  ticks: Set<(dt: number, t: number) => void>
  load(name: string): Promise<Actor>
  /** whether she sees this spot now; never during a film, where the picture changes by cuts */
  seen?(x: number, z: number): boolean
  /** nothing stands there */
  free?(x: number, z: number): boolean
  /** Somebody is no longer needed and walks away. False: out of sight, they may simply go. */
  farewell?(a: Actor): boolean
  /** They are needed again. True: they were still on their way out. */
  recall?(a: Actor): boolean
  /** her pose while she is busy; null = normal */
  pose(name: string, faceTo?: Point): void
  gabiAt(p: Point): void
  /** she walks straight there, also during a lesson */
  walk(p: Point, signal: AbortSignal): Promise<void>
}
export interface Setting { world: World; voice: Voice; screen: Screen; progress: Progress; save(): void; signal: AbortSignal; /** where she stands */ at: Point; /** what she told the people of the village */ about?: { fruit?: string; age?: number } }
export class Left extends Error {}
export const ease = (k: number) => k * k * (3 - 2 * k)
export const bounce = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2

/** What every lesson needs: props and movements that disappear with it, and waiting that stops when she leaves. */
export function craft({ world, voice, screen, progress, save, signal, at: [sx, sz] }: Setting) {
  const today = dayKey(new Date())
  const props: THREE.Object3D[] = [], ticks: ((dt: number, t: number) => void)[] = []
  const add = (o: THREE.Object3D, to: THREE.Object3D = world.scene) => { props.push(o); to.add(o); return o }
  const every = (f: (dt: number, t: number) => void) => { ticks.push(f); world.ticks.add(f) }
  const check = () => { if (signal.aborted) throw new Left() }
  /** The explanation or story that runs now, and whether she chose to go on without the rest of it. */
  type Telling = { gone: boolean; wake: Set<() => void> }
  let telling: Telling | null = null
  const pause = (ms: number, now: Telling | null) => new Promise<void>(r => { if (now?.gone || signal.aborted) return r(); const end = () => { clearTimeout(t); now?.wake.delete(end); r() }, t = setTimeout(end, ms); now?.wake.add(end); signal.addEventListener('abort', end, { once: true }) })
  const wait = async (ms: number) => { await pause(ms, telling); check() }
  const say = async (ids: Line[], at?: [number, () => void]) => { if (!telling?.gone) await voice.say(ids, { signal, at }); check() }
  const skipped = () => !!telling?.gone
  const offerSkip = async (now: Telling, f: () => Promise<void>, label?: string) => {
    telling = now; screen.skip(() => { now.gone = true; screen.skip(null); voice.hush(); for (const w of [...now.wake]) w() }, label)
    try { await f() } finally { if (telling === now) telling = null; screen.skip(null) }
  }
  /** Shows how it goes, with a button to go on. After a press nothing is said or waited for any more, so everything reaches its last place at once. */
  const explain = (f: () => Promise<void>) => offerSkip({ gone: false, wake: new Set() }, f)
  /** What is said after a right answer, with the same button: whoever has heard enough goes straight on. */
  const recap = (f: () => Promise<void>) => offerSkip({ gone: false, wake: new Set() }, f, 'להמשיך בלי לשמוע שוב')
  /** She answered an exercise right: she sees and hears it at once, each time in other words, and only then the whole exercise. */
  const bravo = async (f: () => Promise<void>) => {
    await recap(async () => { screen.hooray(); world.pose('cheer'); await say(['right_1']); world.pose('idle'); await f() }); world.pose('idle')
  }
  /** A small scene with the same button. After a press it stops where it is, and what was still to come does not appear. */
  async function scene(f: (t: { wait: typeof wait; say: typeof say; thing: typeof thing }) => Promise<void>) {
    const now: Telling = { gone: false, wake: new Set() }, go = () => { check(); if (now.gone) throw new Left() }
    await offerSkip(now, () => f({ wait: async ms => { await pause(ms, now); go() }, say: async (ids, at) => { go(); await voice.say(ids, { signal, at }); go() }, thing: (...a) => { go(); return thing(...a) } }).catch(e => { if (!(e instanceof Left) || signal.aborted) throw e }))
  }
  const move = (ms: number, f: (k: number) => void) => new Promise<void>(done => {
    if (signal.aborted) return done()
    let n = 0
    const tick = (dt: number) => { n = Math.min(1, n + dt * 1000 / ms); f(n); if (n === 1) { world.ticks.delete(tick); done() } }
    ticks.push(tick); world.ticks.add(tick); signal.addEventListener('abort', () => done(), { once: true })
  })
  const learn = (item: string, ok: boolean) => { const now = progress.items[item] = answer(progress.items[item] ?? newItem(item), ok, today); if (!ok) now.miss = Math.max(Date.now(), (now.miss ?? 0) + 1); save() }
  /** One question or one word: the first mistake counts at once, also if she leaves right after it. Success counts only without one.
   *  `shown`: she got it right after looking at the way to the answer. That is no mistake, but it does not show yet that she knows it. */
  const attempt = (item: string) => { let clean = true; return { get clean() { return clean }, miss() { if (clean) { clean = false; learn(item, false) } }, pass() { if (clean) learn(item, true); return clean }, shown() { if (clean && !progress.items[item]) { progress.items[item] = { ...newItem(item), due: today }; save() } } } }
  /** Waits, but not after she left: an answer that comes late changes nothing. */
  const until = <T>(p: Promise<T>) => new Promise<T>((ok, no) => { if (signal.aborted) return no(new Left()); signal.addEventListener('abort', () => no(new Left()), { once: true }); p.then(ok, no) })
  /** Somebody comes on foot from where she does not see them, and is asked to do nothing else before they arrive. */
  const person = async (name: string, x: number, z: number, from = 0): Promise<Actor> => {
    const a = await until(world.load(name)); check()
    // The same person may come twice in one lesson (רָץ and then קָפַץ): only the last visit moves them.
    const o = a.object, { userData } = o, tx = sx + x, tz = sz + z, back = world.recall?.(a); if (userData.tick) world.ticks.delete(userData.tick)
    const visit = userData.visit = {}, here = () => userData.visit === visit, [fx, fz] = back ? [o.position.x, o.position.z] : entrance([tx, tz], from || (world.seen?.(tx, tz) ? Math.sign(x) || 1 : 0), world), dx = tx - fx, dz = tz - fz, way = Math.hypot(dx, dz)
    const ms = Math.min(3600, Math.max(way * 330, Math.min(way * 750, 1500))), to = Math.atan2(dx, dz); let coming = way > 0.05, next = 'idle', rest = 0
    add(o); userData.actor = a; every(userData.tick = (dt: number) => a.update(dt * (coming ? Math.max(1, way / ms * 750) : 1))); o.position.set(fx, 0, fz); o.rotation.set(0, coming ? to : 0, 0); o.visible = true
    if (coming) { a.act('walk'); void move(ms, k => { if (!here()) return; if (o.rotation.y !== to) { rest = o.rotation.y; o.rotation.y = to } o.position.x = fx + dx * k; o.position.z = fz + dz * k }).then(() => { coming = false; if (!here()) return; o.rotation.y = rest; a.act(next) }) } else a.act('idle')
    return { object: o, update: a.update, act: n => { if (coming) next = n; else a.act(n) } }
  }
  /** Whoever is seen walks away; everything else goes at once. */
  const dismiss = (p: THREE.Object3D) => { delete p.userData.tick; const a = p.userData.actor as Actor | undefined; if (a && p.parent === world.scene && world.farewell?.(a)) return; p.removeFromParent(); scrap(p) }
  const thing = (name: string, size: number, x: number, y: number, z: number) => { const o = makeThing(name); o.scale.setScalar(size); o.position.set(sx + x, y, sz + z); return add(o) }
  /** The word she read comes to life beside her. */
  async function alive(word: string, text: string, script = false) {
    screen.word(text, script); world.pose('cheer'); voice.chime(5)
    const who = WORD_PEOPLE, what = WORD_THINGS
    // The picture of the word before leaves first, also when this word has none.
    for (const p of props.filter(p => p.userData.guest)) { p.userData.tick && world.ticks.delete(p.userData.tick); p.userData.guest = false; props.splice(props.indexOf(p), 1); dismiss(p) }
    if (who[word]) { const a = await person(who[word], 1.75, 0.3, 2.4); const { visit } = a.object.userData; a.object.userData.guest = true; void wait(1900).then(() => { if (a.object.userData.visit === visit) a.act('cheer') }, () => {}) }
    else if (what[word]) { const o = thing(what[word], 0.01, 1.3, 1.6, 0.6); o.userData.guest = true; every(o.userData.tick = (_: number, t: number) => { o.rotation.y = Math.sin(t) * 0.5; o.position.y = 1.6 + Math.sin(t * 2) * 0.08 }); await move(700, k => o.scale.setScalar(Math.max(0.01, bounce(k) * 0.7))) }
    check()
  }
  const strike = () => { for (const p of props.splice(0)) dismiss(p); for (const f of ticks.splice(0)) world.ticks.delete(f) }

  /** Says whether it was built without a mistake.
   *  Build a word from its pieces, hear it, and see it come to life. `script` shows the pieces in handwriting. `missed` runs at every mistake. */
  async function buildWord(w: Word, known: string[], script = false, extra = 1, missed = () => {}): Promise<boolean> {
    const line = `word_${w.id}`, pieces = script ? [...strip(w.text)] : clusters(w.text), go = attempt(script ? `script_${w.id}` : line)
    progress.recent = [...progress.recent.filter(x => x !== w.id), w.id].slice(-12); save()
    if (!script) void voice.ready?.([line, ...pieces.map(pieceSound).filter(s => s !== null)])
    void voice.say([script ? 'say_script_word' : 'say_build', line], { signal })
    await screen.build(pieces, script ? scriptTiles(pieces) : wordTiles(w.text, known, Math.random, extra), signal, {
      right: i => { const s = script ? null : pieceSound(pieces[i]); if (s) void voice.say([{ id: s, text: pieces[i] }], { signal }); else { voice.hush(); voice.chime(i) } },
      wrong: () => { go.miss(); missed(); void voice.say(['say_again', line], { signal }) },
    }, script ? w.text : undefined); check()
    if (!script) for (let i = 0; i < pieces.length; i++) { screen.light(i); const s = pieceSound(pieces[i]); if (s) await say([{ id: s, text: pieces[i] }]); else await wait(350) }
    screen.light(-1); await say([line]); go.pass()
    await alive(w.id, w.text, script); await say([line, 'yes_1']); return go.clean
  }
  /** She wrote it, but from the end to the start or in an unclear shape: shown once, and she may go on at once or try it. */
  async function howToWrite(id: string, { lines, note }: { lines: Pt[][]; note: Note | null }) {
    if (!note) return
    void voice.say([note === 'way' ? 'pen_way_l' : 'pen_shape_l'], { signal }); const again = await showHow(screen, signal, id, lines, note).catch(() => { throw new Left() }); voice.hush(); if (!again) return
    await screen.trace(id, true, signal, n => voice.chime(n), () => void voice.say(['say_trace'], { signal }), async l => readLetter(id, l)); check(); await say(['pen_better_l'])
  }
  return { howToWrite, add, every, check, wait, say, explain, recap, bravo, scene, skipped, move, learn, attempt, person, thing, strike, buildWord, props, today }
}
/** Where somebody comes from who will stand at `to`: at least `from` steps to that side, and further until she does not see it. A wall in the way is gone round by coming more from the front. */
export function entrance([x, z]: Point, from: number, { seen, free }: Pick<World, 'seen' | 'free'>): Point {
  const side = Math.sign(from), least = Math.abs(from); if (!from || !seen?.(x + from, z)) return [x + from, z]
  let first: Point | null = null
  for (const most of [8, 14]) for (const a of [0, 0.35, 0.7, -0.3, 1.1, -0.8]) for (let d = 1, open = true; d <= most; d += 0.5) {
    const p: Point = [x + side * Math.cos(a) * d, z + Math.sin(a) * d]; if (free && !free(...p)) open = false
    if (d < least || seen(...p)) continue
    if (open) return p
    first ??= p; break
  }
  return first ?? [x + side * 8, z]
}
/** Frees the memory of shapes made for one lesson only. People are kept and used again. */
export function scrap(o: THREE.Object3D) {
  const mine: THREE.Object3D[] = []; o.traverse(x => { mine.push(x) }); if (mine.some(x => (x as THREE.SkinnedMesh).isSkinnedMesh)) return
  for (const x of mine) if (x.userData.own) { const m = x as THREE.Mesh; m.geometry.dispose(); for (const k of [m.material].flat()) k.dispose() }
}
