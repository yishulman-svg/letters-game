import * as THREE from 'three'
import { LETTERS } from '../content/letters'
import { asked as hidden, type Line, type Voice } from '../audio/voice'
import { pickChoices } from '../learning/choices'
import { isMastered } from '../learning/mastery'
import type { Progress } from '../learning/store'
import type { Screen } from '../ui/screen'
import type { Place } from '../world/map'
import { bounce, craft, ease, Left, type World } from './craft'
import { readLetter } from './penmanship'
import { makeLetter, makeThing } from '../world/things'
import { LEVELS, levelKey } from '../learning/levels'
import type { Step } from '../ui/screen'
import { FINALS, huntRound, KEYS, meetings, pieceSound, soundOf, sylText, textOf, wordsToBuild } from './plan'
import { clusters, strip } from '../learning/hebrew'
import { SCENES } from './stories'
import { markQuestions, quietWord } from './marks'
import { SIGNS, wear, type Sign } from '../content/vowels'

export interface Lesson { place: Place; world: World; voice: Voice; screen: Screen; progress: Progress; save(): void; signal: AbortSignal; coloured(): void; /** 1 to 3; level 4 is the handwriting lesson */ level: number }

const FRONT = new THREE.Vector3(0, 0, 1), toEye = new THREE.Vector3()
const praise = () => 'yes_1' // the voice picks one of several

/** One letter place: story, writing, sound hunt, reading. Ends quietly if she leaves. */
export async function playPlace(l: Lesson): Promise<boolean> {
  const { place, world, voice, screen, progress, signal } = l
  const id = place.id, key = KEYS[id], syl = soundOf(id), isEnd = id === 'ץ', [sx, sz] = place.stand
  const known = [...new Set([...progress.done, id])], solid = LETTERS.map(x => x.id).filter(x => progress.items[x] && isMastered(progress.items[x]))
  const level = l.level, steps: Step[] = level === 3 && progress.done.includes(id) ? ['trace', 'hunt', 'build'] : ['story', 'trace', 'hunt', 'build']
  const { howToWrite, add, every, check, wait, say, move, learn, attempt, person, thing, strike, buildWord, props, today } = craft({ ...l, at: place.stand })
  /** The lesson as a whole counts once: any mistake in it is noted at once, and only a lesson without one shows that she knows the letter.
   *  Another letter that she mixed up is noted as well. */
  const whole = attempt(id), slips = new Set<string>([id]), slip = (x: string) => { whole.miss(); if (!slips.has(x)) { slips.add(x); learn(x, false) } }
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
    screen.activity('story', steps)
    const line = textOf(`story_${key}`), turn = line.indexOf(':') / line.length
    let change = () => {}
    if (id === 'ב') {
      const b = thing('balon', 0.7, 1.5, 1.1, 0.3); every((_, t) => { if (b.visible) b.rotation.z = Math.sin(t * 1.7) * 0.1 })
      void move(4500, k => { b.position.y = 1.1 + ease(k) * 1.6 }); change = () => void morph(b)
    } else if (id === 'א') {
      const [a, d] = [await person('ahuva', 1.65, 0.3, 2.2), thing('door', 0.95, -1.5, 1.05, -0.5)]
      setTimeout(() => void move(900, k => { d.rotation.y = -ease(k) * 1.1 }), 3000); change = () => { a.act('cheer'); void morph(d) }
    } else if (id === 'ל') {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.3, 40), new THREE.MeshStandardMaterial({ color: '#8a5230', roughness: 0.8 })); s.position.set(sx + 1.5, 0.15, sz + 0.2); s.castShadow = s.receiveShadow = s.userData.own = true; add(s)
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
    screen.activity('trace', steps); void voice.say(['say_trace'], { signal })
    for (const guided of level < 3 ? [true, false] : [false]) { // in level 3 she writes without help
      const { arrows, free } = await screen.trace(id, guided, signal, n => voice.chime(n), () => void voice.say(['say_trace'], { signal }), async lines => readLetter(id, lines)); check()
      if (arrows) whole.miss() // on her own she needed the arrows again
      await say([syl]); if (free) await howToWrite(id, free)
    }
    const last = FINALS[id]
    if (last && level < 3) { // the shape it takes at the end of a word
      void voice.say(['say_final', last.name], { signal })
      await screen.trace(last.shape, true, signal, n => voice.chime(n), () => void voice.say(['say_trace'], { signal }), async lines => readLetter(last.shape, lines)); check()
      await say([last.name])
    }
    screen.clear(); world.pose('cheer'); await say([praise()])
  }

  async function hunt() {
    screen.activity('hunt', steps); world.pose('idle'); world.gabiAt([sx - 1.6, sz + 0.1])
    const cam = world.camera, group = new THREE.Group(), D = 5; cam.add(group); props.push(group)
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: '#fff6ea', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, fog: false })); veil.position.z = -D - 0.8; veil.userData.own = true; group.add(veil)
    const items = huntRound(id).map(t => {
      const g = new THREE.Group(), o = makeThing(t.id), disc = new THREE.Mesh(new THREE.CircleGeometry(1.28, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, toneMapped: false, fog: false })), ring = new THREE.Mesh(new THREE.RingGeometry(1.24, 1.38, 48), new THREE.MeshBasicMaterial({ color: '#d9cfe8', toneMapped: false, fog: false }))
      disc.userData.own = ring.userData.own = true; disc.position.z = -1.2; ring.position.z = -1.19; o.rotation.set(0.08, -0.28, 0); o.traverse(m => { m.castShadow = m.receiveShadow = false }); g.add(disc, ring, o); g.userData.thing = t.id; group.add(g)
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
    void voice.ready?.(items.map(x => `obj_${x.id}`)); const ask = [isEnd ? 'say_hunt_end' : 'say_hunt', syl]; let left = 3
    // First every thing says its name; an early tap is welcome and simply cuts this short.
    let first: typeof items[0] | null = null, picked = next().then(x => { first = x; voice.hush(); return x })
    void voice.say(ask, { signal }).then(async () => { for (const x of items) { if (first || signal.aborted) return; x.hop = 1; await voice.say([`obj_${x.id}`], { signal }) } if (!first && !signal.aborted) await voice.say(ask, { signal }) })
    while (left) {
      const x = await picked; check()
      if (x.letter === id) {
        x.found = true; x.hop = 1; (x.ring.material as THREE.MeshBasicMaterial).color.set(place.tint); x.ring.scale.setScalar(1.06); voice.chime(3 - left); left--
        picked = left ? next() : picked; const said = voice.say([`obj_${x.id}`, syl], { signal }); if (!left) { await said; check() }
      } else {
        slip(id); x.shake = 1; voice.hush(); const gone = x
        picked = next(); void voice.say(isEnd ? [`obj_${x.id}`, 'say_looking', syl] : [`obj_${x.id}`, 'say_chose', soundOf(x.letter), 'say_looking', syl], { signal }); setTimeout(() => { gone.gone = true }, 1500)
      }
    }
    canvas.removeEventListener('pointerdown', press); world.pose('cheer'); await say([praise()]); group.removeFromParent()
  }
  /** A letter in the coming word that she has not met yet is shown and heard first. One that is silent there is shown inside the word. */
  async function introduce(text: string, word: string) {
    for (const { piece, at, keys } of meetings(text, known, progress.more)) {
      const s = pieceSound(piece)
      if (!s) { screen.inside(clusters(text), at); await say([`name_${KEYS[strip(piece)]}`, 'say_silent']); await wait(400); await say([word]); progress.more.push(...keys); l.save(); continue }
      screen.meet([{ text: piece }]); await say([{ id: s, text: piece }]); await wait(500); await say([{ id: s, text: piece }]); progress.more.push(...keys); l.save()
    }
    screen.clear()
  }

  /** Each mark is remembered on its own: a mistake here says nothing about how well she knows the letter. */
  const ask = async (options: string[], target: string, joined: string, start: string, sign: Sign, lines: Line[], right: Line[], wrong: (x: string) => Line[]) => {
    const go = attempt(`m_${sign.id}`); void voice.say(lines, { signal })
    await screen.choose(options, target, joined, signal, { right: () => { go.pass(); voice.chime(2); return voice.say(right, { signal }) }, wrong: x => { go.miss(); void voice.say([...wrong(x), ...lines], { signal }) } }, { start: `<i>${start}</i>` }); check()
  }
  /** Before a mark is asked by its name for the first time, she sees it and hears what it is called. */
  async function introduceSign(sign: Sign) {
    const chataf = sign.id.startsWith('chataf'), base = `m_${chataf ? 'chataf' : sign.id}`, met = `v_${sign.id}`; if (progress.more.includes(base) || progress.more.includes(met)) return
    screen.meet((chataf ? SIGNS.filter(s => s.id.startsWith('chataf')) : [sign]).map(s => { const c = chataf ? 'ח' : 'ל'; return { text: wear(c, s.sign), bare: wear(c, s.sign.length > 1 ? 'ו' : '') } }))
    await say([chataf ? 'mark_chataf' : `mark_${sign.id}`]); await wait(400); progress.more.push(...(chataf ? SIGNS.filter(s => s.id.startsWith('chataf')).map(s => `v_${s.id}`) : [met])); l.save()
  }
  /** Level 3: the marks on today's letter, by their sound and by their name. */
  async function marks() {
    for (const { kind, target, options } of markQuestions(id, progress.items, today)) {
      const texts = options.map(o => o.text), of = (x: string) => options.find(o => o.text === x)!, heard: Line[] = target.line ? [{ id: target.line, text: target.text }] : []
      if (kind === 'sound') { await ask(texts, target.text, target.text, id, target.sign, ['say_looking', hidden(target.line!, target.text)], heard, x => ['say_chose', { id: of(x).line!, text: x }]); continue }
      await introduceSign(target.sign); const start = textOf('say_where')
      await ask(texts, target.text, target.text, id, target.sign, ['say_where', { id: `name_${key}`, text: `${start} ${id}` }, { id: `with_${target.sign.id}`, text: `${start} ${id} עִם ${target.sign.name}?` }], heard, x => ['say_wears', `with_${of(x).sign.id}`])
    }
  }
  /** The word she has just read, and where its שווא or חטף is. */
  async function findIn({ word, sign, at }: ReturnType<typeof quietWord>) {
    await introduceSign(sign); const pieces = clusters(word.text), sound = (p: string): Line[] => { const s = pieceSound(p); return s ? [{ id: s, text: p }] : [] }
    // Two pieces of a word may look the same: they are then one choice less, and the place of the mark stays the only right one.
    await ask([...new Set(pieces)], pieces[at], pieces[at], '?', sign, [sign.id === 'shva' ? 'say_where_shva' : 'say_where_chataf'], [...sound(pieces[at]), `word_${word.id}`], sound)
  }

  async function read() {
    screen.activity('build', steps); world.pose('idle')
    if (!isEnd && level === 3) await marks()
    else if (!isEnd) { // ץ never opens a syllable, so its lesson goes straight to words
      const pool = known.length > 3 ? known : LETTERS.map(x => x.id).filter(x => x !== 'ץ')
      const asked = level === 1 ? [id, pickChoices({ target: id, known: pool, count: 2, kind: 'sound', solid }).find(x => x !== id) ?? id, id] : [id]
      for (const q of asked) {
        const s = soundOf(q); void voice.say(['say_looking', hidden(s)], { signal })
        await screen.choose(pickChoices({ target: q, known: pool.includes(q) ? pool : [...pool, q], count: 3, kind: 'sound', solid }), q, sylText(q), signal, { right: () => { voice.chime(2); return voice.say([s], { signal }) }, wrong: x => { slip(q); void voice.say(['say_chose', soundOf(x), 'say_looking', hidden(s)], { signal }) } }); check()
      }
    }
    const pick = { items: progress.items, today, recent: progress.recent }, words = wordsToBuild(progress.done, id, pick, level), quiet = level === 3 ? quietWord(id, pick) : null
    if (quiet) words.splice(words.some(w => w.id === quiet.word.id) ? words.findIndex(w => w.id === quiet.word.id) : words.length - 1, 1), words.push(quiet.word)
    for (const w of words) { if (level < 3) await introduce(w.text, `word_${w.id}`); await buildWord(w, known, false, LEVELS[level - 1].extra, whole.miss) }
    if (quiet) await findIn(quiet)
    screen.clear()
  }

  try {
    world.gabiAt([sx - 1.1, sz + 1.5]); screen.tint(place.tint)
    if (steps.includes('story')) await story(); await write(); strike(); await hunt(); strike(); await read()
    whole.pass()
    const fresh = !progress.done.includes(id)
    if (fresh) progress.done.push(id)
    if (!progress.more.includes(levelKey(level, id))) progress.more.push(levelKey(level, id)); l.save()
    strike(); screen.activity(null); world.pose('cheer'); l.coloured()
    return fresh
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e } finally { strike(); screen.activity(null) }
}
