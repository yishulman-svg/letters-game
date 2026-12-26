import * as THREE from 'three'
import type { Line } from '../audio/voice'
import { ACTS, bookKey, questions, sentence, wordText, type Book, type Page } from '../content/books'
import { clusters } from '../learning/hebrew'
import type { Daylight } from '../world/daylight'
import type { Life } from '../world/life'
import { makePopup, PAGE } from '../world/popup'
import { flat, Kit } from '../world/kit'
import { paint } from '../world/look'
import { makeThing } from '../world/things'
import type { View } from '../world/view'
import { bounce, craft, ease, Left, type Setting } from './craft'
import { pieceSound, textOf } from './plan'
import { WORD_THINGS } from './stories'

/** Who and what stands on the pages. */
/** They were modelled from the side and look to the right; all others look at us. */
const SIDEWAYS = ['sus', 'chamor', 'oniya', 'tzav']
const PEOPLE: Record<string, string> = { aba: 'aba', saba: 'saba', chana: 'chana', yeled: 'dan' }
const THINGS: Record<string, string> = { ...WORD_THINGS, nachal: 'yam', chalav: 'chalav' }
const TALL: Record<string, number> = { aba: 1.24, saba: 1.16, chana: 1, yeled: 0.98, pil: 1.3, sus: 1.25, chamor: 1.2, oniya: 1.3, geshem: 1.2, achbar: 0.8, dag: 0.8, tzav: 0.85, arnav: 1.15, dubi: 1.15, buba: 1.05, kelev: 1.05, nachal: 1, marak: 0.95, lechem: 0.95, chalav: 1 }
/** A stream between two banks, with stones to step on. */
const brook = (): THREE.Group => {
  const k = new Kit(), line = (z: number): [number, number][] => Array.from({ length: 25 }, (_, i) => [-1.2 + i * 0.1, z + Math.sin(i * 0.42) * 0.12])
  k.add(new THREE.BoxGeometry(2.4, 0.16, 1.3), 'leaf', [0, 0.08, 0]); const water = flat([...line(-0.32), ...line(0.32).reverse()], 0.05).rotateX(-Math.PI / 2); k.add(water, 'sky', [0, 0.165, 0])
  for (const z of [-0.14, 0.02, 0.17]) k.add(flat([...line(z - 0.014), ...line(z + 0.014).reverse()], 0.02).rotateX(-Math.PI / 2), 'white', [0, 0.2, 0])
  for (const [x, z] of [[-0.35, 0.18], [0, -0.05], [0.36, -0.22]]) k.ball('rock', 0.14, [x, 0.22, z], [1.2, 0.6, 1]); for (const [x, z, c] of [[-0.9, 0.5, 'pink'], [0.8, 0.45, 'gold'], [0.95, -0.52, 'pink'], [-0.7, -0.5, 'white']] as const) { k.cyl('leaf', 0.018, 0.018, 0.3, [x, 0.3, z]); k.ball(c, 0.085, [x, 0.48, z], [1, 0.7, 1]) }
  paint(k.g, { animated: true }); return k.g
}
interface Puppet { word: string; pivot: THREE.Group; inner: THREE.Group; x: number; person?: { act(n: string): void } }

/** One little book: she reads a sentence by herself, and then the page comes to life. At the end the pictures ask her back. */
export async function readBook(l: Setting, book: Book, more: { view: View; life: Life; daylight: Daylight; calm: boolean }): Promise<boolean> {
  const { screen, voice, world, signal, progress, save, at: [sx, sz] } = l, c = craft(l), { say, wait, check, move, every, attempt } = c, { view, life, calm } = more
  const popup = makePopup(book.place, book.tint), film = view.film = { pos: new THREE.Vector3(), look: new THREE.Vector3(), k: 0 }, scaled = new Set<THREE.Object3D>()
  let puppets: Puppet[] = [], cast = new THREE.Group(), playing: ((t: number) => void) | null = null, clock = 0
  popup.object.position.set(sx, 0, sz + 1.85); c.add(popup.object); popup.floor.add(cast); popup.open(0)
  let free = 0.56, room = 0.56 // the part of the screen above the words
  const frame = (dt: number) => { // the open book fills whatever the words leave free
    const a = THREE.MathUtils.degToRad(world.camera.fov) / 2, { aspect } = world.camera; free += (room - free) * (calm ? 1 : Math.min(1, dt * 3.5))
    const d = Math.max(2.35 / (free * 0.93 * 2 * Math.tan(a)), (PAGE.wide + 0.5) / (0.96 * 2 * Math.tan(a) * aspect)), low = (0.5 - free * 0.53) * 2 * d * Math.tan(a)
    film.pos.set(sx, PAGE.y + 0.78 - low + d * 0.32, sz + 1.85 + d * 0.95); film.look.set(sx, PAGE.y + 0.78 - low, sz + 1.85)
  }
  let since = 1
  frame(1); every(dt => {
    if ((since += dt) > 0.2) { since = 0; const top = screen.top(); if (top) room = Math.min(0.78, Math.max(0.3, top)) }
    frame(dt); film.k = calm ? 1 : Math.min(1, film.k + dt * 0.9); clock += dt; playing?.(clock)
  })
  const size = (o: THREE.Object3D, tall: number) => { const b = new THREE.Box3().setFromObject(o), s = tall / Math.max(b.max.y - b.min.y, (b.max.x - b.min.x) * 0.8, 0.01); o.scale.setScalar(s); o.position.y = -b.min.y * s }
  const puppet = async (word: string, x: number, few: boolean, z = 0.05): Promise<Puppet> => {
    const pivot = new THREE.Group(), inner = new THREE.Group(); pivot.position.set(x, 0.03, z); pivot.add(inner)
    if (PEOPLE[word]) { const a = await c.person(PEOPLE[word], 0, 0); a.object.position.set(0, 0, 0); a.object.scale.setScalar((TALL[word] ?? 1) * 0.62); scaled.add(a.object); inner.add(a.object); cast.add(pivot); return { word, pivot, inner, x, person: a } }
    const o = word === 'nachal' ? brook() : makeThing(THINGS[word]), s = new THREE.Group(); s.add(o); size(o, (TALL[word] ?? 0.8) * (few ? 1 : 0.72)); inner.add(s); cast.add(pivot); return { word, pivot, inner, x }
  }
  const waste: { dispose(): void }[] = []
  const clear = () => { playing = null; for (const p of puppets) p.pivot.removeFromParent(); puppets = []; for (const x of waste.splice(0)) x.dispose() }
  const fold = (p: Puppet, k: number) => { p.pivot.rotation.x = -(1 - k) * 1.5; p.pivot.scale.setScalar(Math.max(0.01, k)) }
  /** The things of this page rise from the paper. */
  const rise = async (p: Page) => {
    clear(); const verb = p.words.find(w => ACTS.includes(w)), nouns = p.words.filter(w => !ACTS.includes(w) && THINGS[w] !== undefined || PEOPLE[w]), wide = nouns.length > 2 ? 0.92 : 0.7
    puppets = await Promise.all(nouns.map((w, i) => puppet(w, nouns.length > 1 ? ((nouns.length - 1) / 2 - i) * wide : 0, nouns.length < 2))); check()
    for (const q of puppets) fold(q, 0)
    voice.chime(3); await Promise.all(puppets.map(async (q, i) => { await wait(i * 160); await move(620, k => fold(q, calm ? 1 : bounce(k))) })); check()
    act(p, verb)
  }
  /** What the sentence tells happens on the page, again and again while she looks. */
  const act = (p: Page, verb?: string) => {
    const [who, what] = puppets, t0 = clock; if (!who) return
    /** turns the body so that the face points there: 0 at us, a quarter turn to the right is 1.57 */
    const side = SIDEWAYS.includes(who.word), rest = side ? -0.75 : 0, face = (a: number) => {
      if (!side) { who.inner.rotation.y = a; return }
      const left = a < 0; who.inner.scale.x = left ? -1 : 1; who.inner.rotation.y = a + (left ? 1 : -1) * Math.PI / 2 // mirrored, so that the painted side stays towards us
    }
    const body = who.inner, wave = (t: number, s: number) => Math.sin(t * s), loop = (t: number, n: number) => ((t % n) / n)
    who.person?.act(verb === 'ratz' ? 'run' : verb && ['ba', 'baa'].includes(verb) ? 'walk' : 'idle')
    const puff = (tint: string) => { life.burst(sx + who.pivot.position.x, PAGE.y + 0.7, sz + 1.95, tint, 0.45) }
    // Cold: snowflakes of paper fall around it. Warm: little clouds of steam rise from it.
    const bits: THREE.Mesh[] = []
    if (verb === 'kar' || verb === 'cham' || verb === 'lavan') {
      const cold = verb === 'kar', geo = verb === 'lavan' ? flat([[0, 0.12], [0.025, 0.025], [0.12, 0], [0.025, -0.025], [0, -0.12], [-0.025, -0.025], [-0.12, 0], [-0.025, 0.025]], 0.01) : cold ? new THREE.CircleGeometry(0.045, 6) : new THREE.SphereGeometry(0.075, 14, 10)
      for (let i = 0; i < (cold ? 26 : 9); i++) { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: cold ? '#dff2ff' : '#fff3e2', emissiveIntensity: 0.5, transparent: true, side: THREE.DoubleSide, depthWrite: cold })); who.pivot.add(m); bits.push(m); waste.push(m.material as THREE.Material) } waste.push(geo)
    }
    const drift = (t: number, up: boolean) => bits.forEach((m, i) => { const k = (t * (up ? 0.34 : 0.24) + i * 0.618) % 1, x = up ? Math.sin(i * 2.4) * 0.24 : ((i * 0.381) % 1 - 0.5) * 2.5; m.position.set(x + Math.sin(t * 1.3 + i) * 0.06, up ? 0.62 + k * 0.75 : 1.55 * (1 - k), up ? 0.05 : 0.45 - (i % 5) * 0.16); m.rotation.set(t + i, t * 0.7 + i, 0); m.scale.setScalar(up ? 0.5 + k : 1); (m.material as THREE.Material).opacity = Math.sin(k * Math.PI) * (up ? 0.6 : 0.95) })
    let last = -9; const now = (t: number, gap: number, f: () => void) => { if (t - last > gap) { last = t; f() } }
    const plays: Record<string, (t: number) => void> = {
      ba: t => { const k = Math.min(1, t / 2.2); who.pivot.position.x = 1.15 * (1 - ease(k)); face(rest + (-1.35 - rest) * (1 - Math.max(0, k * 6 - 5))); if (!who.person) body.position.y = Math.abs(wave(t, 9)) * 0.06 * (1 - k); if (k === 1) now(t, 99, () => who.person?.act('cheer')) },
      ratz: t => { const k = loop(t, 3.4), left = k < 0.5, q = left ? k * 2 : 2 - k * 2; who.pivot.position.x = 1 - q * 2; face(left ? -1.4 : 1.4); if (!who.person) { body.position.y = Math.abs(wave(t, 13)) * 0.12; body.rotation.z = wave(t, 13) * 0.08 } },
      kafatz: t => { const k = loop(t, 1.1), h = Math.max(0, Math.sin(k * Math.PI * 1.25)); body.position.y = h * 0.52; const s = k > 0.8 ? 1 - (k - 0.8) * 0.9 : 1; body.scale.set(2 - s, s, 2 - s) },
      kana: t => { if (!what) return; const k = Math.min(1, t / 1.5), e = ease(k); what.pivot.position.x = what.x + (who.x - 0.42 - what.x) * e; what.inner.position.y = Math.sin(e * Math.PI) * 0.6 + 0.1 * e; what.pivot.position.z = 0.05 + 0.3 * e; if (k === 1) { now(t, 99, () => { who.person?.act('cheer'); puff(book.tint) }); what.inner.rotation.y = wave(t, 1.6) * 0.5 } },
      zaz: t => { who.pivot.position.x = wave(t, 0.9) * 0.62; face(Math.cos(t * 0.9) > 0 ? 1.1 : -1.1); body.rotation.z = wave(t, 7) * 0.05 },
      ala: t => { const k = ease(Math.min(1, t / 2.6)); body.position.y = k * 0.66; who.pivot.position.x = 0.75 - k * 0.75; body.rotation.z = (1 - k) * k * 1.3; face(rest - 0.8 * (1 - k)) },
      lavan: t => { body.rotation.y = wave(t, 1.2) * 0.6; bits.forEach((m, i) => { const a = i * 2.4; m.position.set(Math.cos(a) * (0.5 + i % 3 * 0.1), 0.5 + Math.sin(a) * 0.5, 0.25); m.scale.setScalar(Math.max(0.01, Math.sin(t * 2.2 + i * 1.7))); m.rotation.z = t * 0.5 }) },
      katan: t => { const k = ease(Math.min(1, t / 1.4)); body.scale.setScalar(1 - 0.52 * k); body.rotation.y = wave(t, 1.8) * 0.4; body.position.y = t > 1.6 ? Math.abs(wave(t, 5)) * 0.06 : 0 },
      rach: t => { const s = 1 + wave(t, 4.6) * 0.13; body.scale.set(2 - s, s, 2 - s); body.rotation.z = wave(t, 2.3) * 0.07 },
      kar: t => { body.position.x = Math.sin(t * 34) * 0.018 * (Math.sin(t * 1.6) > 0 ? 1 : 0); drift(t, false) },
      cham: t => { body.scale.setScalar(1 + wave(t, 2.4) * 0.03); drift(t, true) },
    }
    plays.baa = plays.ba
    if (verb === 'ala') { const hill = new THREE.Mesh(new THREE.SphereGeometry(0.72, 32, 16, 0, 7, 0, 1.6), new THREE.MeshStandardMaterial({ color: '#8fd06a', roughness: 0.95 })); hill.scale.set(1.25, 0.9, 0.8); hill.position.set(-0.05, 0, -0.1); hill.userData.own = true; hill.castShadow = hill.receiveShadow = true; cast.add(hill); puppets.push({ word: '', pivot: hill as unknown as THREE.Group, inner: new THREE.Group(), x: 0 }); c.props.push(hill) }
    const play = verb ? plays[verb] : (t: number) => puppets.forEach((q, i) => { q.inner.position.y = Math.max(0, Math.sin(t * 3 - i * 1.1)) * 0.2; q.inner.rotation.y = Math.sin(t + i) * 0.3 })
    playing = calm ? t => { if (['kana', 'ala', 'ba', 'baa', 'katan'].includes(verb ?? '')) play(Math.max(9, t - t0)) } : t => play(t - t0)
  }
  const spoken = (p: Page): Line[] => p.words.map(w => `word_${w}`)
  const turn = async () => { world.pose('idle'); voice.hush(); voice.remind(['book_read']); if (puppets.length) { const old = puppets; playing = null; await move(calm ? 1 : 260, k => old.forEach(q => { if (q.word) fold(q, 1 - k) })) } clear(); voice.chime(1); await move(calm ? 1 : 620, k => popup.turn(ease(k))); popup.turn(1); check() }
  try {
    screen.activity('build', ['build']); screen.tint(book.tint); void world.walk([sx - 2.25, sz + 1.1], signal); world.gabiAt([sx + 2.3, sz + 1.3])
    await move(calm ? 1 : 1100, k => popup.open(calm ? 1 : bounce(k))); popup.open(1); check()
    let intro: Line[] = ['book_read']
    for (const [n, page] of book.pages.entries()) {
      if (n) await turn()
      const card = screen.read(page.words.map(wordText), [n, book.pages.length], signal, async i => {
        const id = page.words[i], line = `word_${id}`, pieces = clusters(wordText(id)); attempt(line).shown() // she wanted help with it, so it comes back another day
        await voice.say([...pieces.flatMap((x): Line[] => { const s = pieceSound(x); return s ? [{ id: s, text: x }] : [] }), line], { signal })
        voice.remind([line]) // the speaker says the word she asked for, never one of another page
      })
      if (intro.length) void voice.say(intro, { signal }); else { voice.hush(); screen.say(textOf('book_read').split('.')[0] + '.') } intro = []
      await card.ready; check(); voice.hush()
      const up = rise(page); up.catch(() => {}); for (const [i, line] of spoken(page).entries()) { card.light(i); await say([line]) } card.light(-1); voice.remind(spoken(page)); await up
      if (n === book.pages.length - 1 && !page.key) world.pose('cheer')
      await card.next(); check()
    }
    const go = attempt(`book_${book.id}`)
    for (const [n, q] of questions(book).entries()) {
      await turn(); screen.clear(); await rise(q.page); if (n < 1) await wait(300)
      void voice.say(['book_which'], { signal })
      await screen.sentences(q.options.map(sentence), sentence(q.page), signal, {
        right: () => { voice.chime(3 + n); return say(spoken(q.page)).catch(() => {}) },
        wrong: x => { go.miss(); const p = q.options.find(o => sentence(o) === x)!; void voice.say([...spoken(p), 'say_again', 'book_which'], { signal }) },
      }); check()
    }
    go.pass(); const first = !progress.more.includes(bookKey(book.id)); if (first) { progress.more.push(bookKey(book.id)); save() }
    playing = null; screen.clear(); voice.chime(5); life.burst(sx, PAGE.y + 1, sz + 2, book.tint, 1.4); world.pose('cheer'); await say(['book_end']); await wait(500)
    return first
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e }
  finally { for (const o of scaled) o.scale.setScalar(1); clear(); c.strike(); popup.free(); if (view.film === film) view.film = null; screen.activity(null) }
}
