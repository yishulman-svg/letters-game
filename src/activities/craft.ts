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
  const offerSkip = async (now: Telling, f: () => Promise<void>) => {
    telling = now; screen.skip(() => { now.gone = true; screen.skip(null); voice.hush(); for (const w of [...now.wake]) w() })
    try { await f() } finally { if (telling === now) telling = null; screen.skip(null) }
  }
  /** Shows how it goes, with a button to go on. After a press nothing is said or waited for any more, so everything reaches its last place at once. */
  const explain = (f: () => Promise<void>) => offerSkip({ gone: false, wake: new Set() }, f)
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
  const person = async (name: string, x: number, z: number, from = 0) => {
    const a = await until(world.load(name)); check()
    // The same person may come twice in one lesson (רָץ and then קָפַץ): only the last visit moves them.
    const { userData } = a.object; if (userData.tick) world.ticks.delete(userData.tick)
    const visit = userData.visit = {}, here = () => userData.visit === visit
    add(a.object); every(userData.tick = (dt: number) => a.update(dt)); a.object.position.set(sx + x + from, 0, sz + z); a.object.rotation.set(0, 0, 0); a.object.visible = true
    if (from) { a.act('walk'); a.object.rotation.y = from > 0 ? -Math.PI / 2 : Math.PI / 2; void move(Math.abs(from) * 750, k => { if (here()) a.object.position.x = sx + x + from * (1 - k) }).then(() => { if (!here()) return; a.object.rotation.y = 0; a.act('idle') }) } else a.act('idle')
    return a
  }
  const thing = (name: string, size: number, x: number, y: number, z: number) => { const o = makeThing(name); o.scale.setScalar(size); o.position.set(sx + x, y, sz + z); return add(o) }
  /** The word she read comes to life beside her. */
  async function alive(word: string, text: string, script = false) {
    screen.word(text, script); world.pose('cheer'); voice.chime(5)
    const who = WORD_PEOPLE, what = WORD_THINGS
    // The picture of the word before leaves first, also when this word has none.
    for (const p of props.filter(p => p.userData.guest)) { p.userData.tick && world.ticks.delete(p.userData.tick); p.userData.guest = false; delete p.userData.tick; p.removeFromParent(); props.splice(props.indexOf(p), 1); scrap(p) }
    if (who[word]) { const a = await person(who[word], 1.75, 0.3, 2.4); const { visit } = a.object.userData; a.object.userData.guest = true; void wait(1900).then(() => { if (a.object.userData.visit === visit) a.act('cheer') }, () => {}) }
    else if (what[word]) { const o = thing(what[word], 0.01, 1.3, 1.6, 0.6); o.userData.guest = true; every(o.userData.tick = (_: number, t: number) => { o.rotation.y = Math.sin(t) * 0.5; o.position.y = 1.6 + Math.sin(t * 2) * 0.08 }); await move(700, k => o.scale.setScalar(Math.max(0.01, bounce(k) * 0.7))) }
    check()
  }
  const strike = () => { for (const p of props.splice(0)) { delete p.userData.tick; p.removeFromParent(); scrap(p) } for (const f of ticks.splice(0)) world.ticks.delete(f) }

  /** Says whether it was built without a mistake.
   *  Build a word from its pieces, hear it, and see it come to life. `script` shows the pieces in handwriting. `missed` runs at every mistake. */
  async function buildWord(w: Word, known: string[], script = false, extra = 1, missed = () => {}): Promise<boolean> {
    const line = `word_${w.id}`, pieces = script ? [...strip(w.text)] : clusters(w.text), go = attempt(script ? `script_${w.id}` : line)
    progress.recent = [...progress.recent.filter(x => x !== w.id), w.id].slice(-12); save()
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
  return { howToWrite, add, every, check, wait, say, explain, scene, skipped, move, learn, attempt, person, thing, strike, buildWord, props, today }
}
/** Frees the memory of shapes made for one lesson only. People are kept and used again. */
export function scrap(o: THREE.Object3D) {
  const mine: THREE.Object3D[] = []; o.traverse(x => { mine.push(x) }); if (mine.some(x => (x as THREE.SkinnedMesh).isSkinnedMesh)) return
  for (const x of mine) if (x.userData.own) { const m = x as THREE.Mesh; m.geometry.dispose(); for (const k of [m.material].flat()) k.dispose() }
}
