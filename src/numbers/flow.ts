import * as THREE from 'three'
import { asked, type Line } from '../audio/voice'
import { craft, ease, Left, type Setting } from '../activities/craft'
import type { Step } from '../ui/screen'
import type { Place } from '../world/map'
import { SumCard, frame, line } from './card'
import { STALLS, stallKey, type Tale, type Task } from './content'
import { answerOf, itemOf, mixed, options, question, sayNumber, solved, spoken, starsAt, tasks } from './plan'
import { Table } from './table'

type Look = 'objects' | 'picture' | 'find' | 'digits'
const RED = '#e8403f', BLUE = '#3f7df5', WOOD = '#d9a05c'
const STEPS: Step[][] = [['story', 'do', 'solve', 'trace'], ['story', 'solve', 'trace'], ['story', 'solve']]
/** The story told last in each stall, so that the next visit tells another one. */
const told = new Map<string, string>()

/** One stall: a story, moving and counting, exercises, and writing. Ends quietly if she leaves. True when it is the first time. */
export async function playStall(setting: Setting, place: Place, level: number, colour: () => void): Promise<boolean> {
  const { world, voice, screen, progress, save, signal } = setting, stall = STALLS.find(s => s.id === place.id)!, steps = STEPS[level - 1]
  const { add, every, check, wait, say, move, attempt, thing, strike, today } = craft(setting)
  let card: SumCard, table: Table
  const newCard = () => card = new SumCard(screen, signal)
  const newTable = () => { table?.end(); return table = new Table(world.camera, add, every, () => card.top, signal) }
  const next = async () => { const a = await card.next().catch(() => { throw new Left() }); check(); return a }
  const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

  // ---- the objects of an exercise
  const rows = (n: number) => n > 5 ? 2 : 1
  /** Lays out the exercise. Adding: a red and a blue tray above a large one. Taking away and counting: one tray. */
  function lay(t: Task, what: string) {
    table.clear(); table.visible = true
    if (t.kind === 'add') {
      const big = Math.max(t.a, t.b), cols = big > 4 ? 5 : Math.max(2, Math.min(big, 4)), r = Math.max(1, Math.ceil(big / cols))
      table.tray('a', { at: [0, 0, 0.5, 0.5], cols, rows: r, colour: RED }); table.tray('b', { at: [0.5, 0, 0.5, 0.5], cols, rows: r, colour: BLUE }); table.tray('all', { at: [0, 0.5, 1, 0.5], cols: 5, rows: 2, colour: WOOD })
      for (let i = 0; i < t.a; i++) table.put(what, 'a', i); for (let i = 0; i < t.b; i++) table.put(what, 'b', i)
    } else {
      table.tray('all', { at: [0, 0, 1, 1], cols: 5, rows: rows(t.a), colour: WOOD }); for (let i = 0; i < t.a; i++) table.put(what, 'all', i)
    }
  }
  /** Counts aloud what lies in a tray, one object after another. */
  async function countIn(tray: string) { const all = table.in(tray); if (!all.length) return say(spoken(0)); for (const [i, p] of all.entries()) { p.hop = 1; await say(spoken(i + 1)) } }
  /** After a mistake, or when she asks: the objects show how it goes. */
  async function show(t: Task, what: string) {
    lay(t, what); await wait(600)
    if (t.kind === 'add') { let n = 0; for (const p of [...table.in('a'), ...table.in('b')]) { table.move(p, 'all', n++); await say(spoken(n)) } }
    else if (t.kind === 'sub') { for (const p of table.in('all').slice(t.a - t.b)) { p.gone = true; voice.chime(1); await wait(380) } await wait(400); await countIn('all') }
    else await countIn('all')
  }

  // ---- one exercise, until it is right
  async function solve(t: Task, look: Look, what: string, intro?: Line[], laid = false) {
    const right = answerOf(t), go = attempt(itemOf(t)), lines: Line[] = intro ?? (look === 'find' ? ['say_n_find', ...sayNumber(t.a).map(id => asked(id))] : look === 'digits' && t.kind === 'count' ? ['say_n_number', ...sayNumber(t.a).map(id => asked(id))] : question(t))
    const bare = t.kind === 'count'
    let left = options(t, look === 'objects' ? 3 : 4), write = look === 'digits' || (bare && level === 3), unread = 0, helped = false
    newCard(); if (!laid) newTable().visible = false
    const pose = () => {
      card.exercise(bare ? null : t); card.draw(look === 'picture' && !helped ? (bare || Math.random() < 0.5 ? frame(t) : line(t)) : null)
      const pad = write ? card.page(right > 9 ? 2 : 1) : (card.choices(left), null)
      if (look !== 'objects' && !helped && !(bare && look !== 'picture')) card.offerHelp()
      return pad
    }
    let pad = pose()
    if (look === 'objects' && !laid) lay(t, what)
    void voice.say(lines, { signal })
    for (;;) {
      const a = await next()
      if (a === right) break
      voice.hush()
      if (a === 'unclear') {
        // Her writing was not read: that says nothing about the answer. After three times she chooses instead.
        if (++unread > 2) { write = false; newCard(); pad = pose(); void voice.say(lines, { signal }) } else { pad?.wipe(); void voice.say(['say_n_unclear'], { signal }) }
        continue
      }
      if (a !== 'help') { go.miss(); left = left.filter(x => x !== a); card.wrong(a); if (left.length < 2) left = [right] }
      if (a !== 'help') await say(['say_n_together']); helped = true
      newCard(); if (!table || !table.visible) newTable()
      card.exercise(bare ? null : t); await show(t, what); newCard(); pad = pose(); void voice.say(bare ? ['say_n_many'] : lines, { signal })
    }
    if (write) voice.chime(3); card!.right(right); voice.chime(4)
    if (look === 'objects' || helped) for (const p of table.in('all')) p.hop = 1
    await say(solved(t)); go.pass(); await wait(350); table.end(); strike(); screen.clear()
  }

  // ---- moving and counting
  /** "Put seven on the tray." She moves as many as she thinks and says when she is ready. */
  async function put(n: number, what: string) {
    const go = attempt(itemOf({ kind: 'count', a: n, b: 0 })), top = stall.id === 'apples' ? 5 : 10, many = Math.min(10, n + 2 + Math.floor(Math.random() * 2)); let misses = 0
    newCard(); newTable(); card.exercise({ kind: 'count', a: n, b: 0 }, false); card.ready()
    table.tray('heap', { at: [0, 0, 1, 0.5], cols: 5, rows: rows(many), colour: WOOD, bare: true }); table.tray('all', { at: [0, 0.5, 1, 0.5], cols: 5, rows: top / 5, colour: place.tint })
    for (let i = 0; i < many; i++) table.put(what, 'heap', i)
    void voice.say(['say_n_put', ...spoken(n), 'say_n_ready'], { signal })
    for (;;) {
      const done = next().then(() => null), got = await Promise.race([done, table.touch(() => true)])
      check()
      if (got) {
        if (got.tray === 'heap') { if (table.in('all').length < top) { table.move(got, 'all'); void voice.say(spoken(table.in('all').length), { signal }) } else got.hop = 1 }
        else { table.move(got, 'heap'); voice.hush(); voice.chime(0) }
        continue
      }
      table.stop(); voice.hush(); const all = table.in('all')
      if (all.length === n) break
      go.miss(); misses++; await say(['say_n_together']); all.forEach((p, i) => { p.slot = i }); await countIn('all')
      if (misses > 1) { // shown once, then she does it again
        for (const p of table.in('all').slice(n)) table.move(p, 'heap'); while (table.in('all').length < n) table.move(table.in('heap')[0], 'all')
        await wait(500); await countIn('all'); await wait(400); for (const p of table.in('all')) table.move(p, 'heap')
      }
      void voice.say(['say_n_put', ...spoken(n)], { signal })
    }
    voice.chime(4); for (const p of table.in('all')) p.hop = 1; await say(spoken(n)); go.pass(); await wait(300); table.end(); strike(); screen.clear()
  }
  /** She pours both trays together and counts on, or lets some go. Then she says how many. */
  async function act(t: Task, what: string) {
    newCard(); newTable(); card.exercise(t); lay(t, what); let n = 0
    void voice.say(t.kind === 'add' ? ['say_n_join'] : ['say_n_away', ...spoken(t.b)], { signal })
    while (n < (t.kind === 'add' ? t.a + t.b : t.b)) {
      const p = await table.touch(x => t.kind !== 'add' || x.tray !== 'all'); check(); n++
      if (t.kind === 'add') table.move(p, 'all', n - 1); else p.gone = true
      void voice.say(spoken(n), { signal })
    }
    await wait(900); if (t.kind === 'sub') table.in('all').forEach((p, i) => { p.slot = i; p.hop = 0.6 })
    await solve(t, 'objects', what, [t.kind === 'add' ? 'say_n_all' : 'say_n_left'], true)
  }

  // ---- the story, beside her in the street
  async function story(tale: Tale) {
    screen.activity('story', steps); const { a, b, kind } = tale.task, [sx, sz] = setting.at, size = 0.2
    world.gabiAt([sx - 2.9, sz + 0.7])
    const hopIn = (o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, ms = 620) => move(ms, k => { o.position.lerpVectors(from, to, ease(k)); o.position.y += Math.sin(k * Math.PI) * 0.7; o.rotation.z = (1 - k) * 5 })
    const basket = (x: number, colour?: string) => { const s = thing('sal', 0.62, x, 0.46, 0.75); s.rotation.y = 0.3; if (colour) { const band = add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 10, 40).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: colour, roughness: 0.7 }))); band.userData.own = true; band.position.set(sx + x, 0.36, sz + 0.75) } return new THREE.Vector3(sx + x, 0.62, sz + 0.75) }
    const pour = async (n: number, to: THREE.Vector3, side: number) => { for (let i = 0; i < n; i++) { if (signal.aborted) return; const o = thing(tale.thing, size, side * 2.6, 0.2, 1.7), from = o.position.clone(), end = to.clone().add(new THREE.Vector3(((i % 3) - 1) * 0.2, Math.floor(i / 3) * 0.16, ((i % 2) - 0.5) * 0.2)); voice.chime(Math.min(5, i)); await hopIn(o, from, end) } }
    if (kind === 'sub') {
      const bar = add(new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.09, 0.12), new THREE.MeshStandardMaterial({ color: '#b57b4a', roughness: 0.8 }))); bar.userData.own = true; bar.position.set(sx, 0.62, sz + 1.1)
      for (const x of [-1.7, 0, 1.7]) { const leg = add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.6, 0.09), new THREE.MeshStandardMaterial({ color: '#8a5230', roughness: 0.8 }))); leg.userData.own = true; leg.position.set(sx + x, 0.3, sz + 1.1) }
      const birds = Array.from({ length: a }, (_, i) => thing(tale.thing, 0.21, (i - (a - 1) / 2) * 0.52, 0.86, 1.1)); every((_, t) => birds.forEach((o, i) => { if (!o.userData.away) o.rotation.z = Math.sin(t * 2.4 + i * 1.3) * 0.06 }))
      await say([tale.line], [0.36, () => birds.slice(a - b).forEach((o, i) => { o.userData.away = true; const from = o.position.clone(); void wait(i * 420).then(() => { voice.chime(i); return move(1700, k => { o.position.set(from.x + k * 2.4, from.y + ease(k) * 4.2, from.z - k * 1.5); o.rotation.z = 0.4 + Math.sin(k * 40) * 0.18; o.scale.setScalar(0.21 * (1 - k * 0.6)) }) }).catch(() => {}) })])
    } else if (kind === 'add') { const one = basket(-1.4, RED), two = basket(1.4, BLUE); void pour(a, one, -1).then(() => pour(b, two, 1)).catch(() => {}); await say([tale.line]) }
    else { const at = basket(1.35); void pour(a, at, -1).catch(() => {}); await say([tale.line]) }
    await wait(500); strike()
    await solve(tale.task, level === 1 || tale.task.kind === 'count' ? 'objects' : level === 2 ? 'picture' : 'digits', tale.thing, kind === 'count' ? ['say_n_many'] : question(tale.task))
  }

  // ---- the lesson
  const praise = async () => { world.pose('cheer'); await say(['yes_1']); world.pose('idle') }
  try {
    screen.tint(place.tint); world.gabiAt([place.stand[0] - 1.2, place.stand[1] + 1.4])
    const tale = pick(stall.tales.filter(x => x.line !== told.get(stall.id))); told.set(stall.id, tale.line)
    const counting = tale.task.kind === 'count', used = [itemOf(tale.task)], things = mixed(stall.things)
    const draw = (n: number) => { const ts = tasks(stall.id, level, n, progress, today, Math.random, used); used.push(...ts.map(itemOf)); return ts }
    await story(tale)
    if (level === 1) {
      screen.activity('do', steps); for (const [i, t] of draw(2).entries()) { const what = things[i % things.length]; if (counting) await put(t.a, what); else await act(t, what) }
      await praise()
    }
    screen.activity('solve', steps); let last = tale.task
    // The five apples have only five numbers: when all were used, they come round again.
    let list = draw(level === 1 ? 2 : 4); if (list.length < 2) list = tasks(stall.id, level, 3, progress, today)
    for (const [i, t] of list.entries()) { await solve(t, level === 1 ? 'objects' : level === 3 ? 'digits' : counting && i % 2 ? 'find' : 'picture', things[i % things.length]); last = t }
    if (level < 3) {
      screen.activity('trace', steps); world.pose('idle'); const n = counting && stall.id === 'bakery' && level === 1 ? tale.task.a : answerOf(last)
      for (const d of String(n)) {
        await say([...spoken(Number(d)), 'say_n_write'])
        for (const guided of level === 1 ? [true, false] : [false]) { await screen.trace(`d${d}`, guided, signal, k => voice.chime(k), () => void voice.say(['say_n_write'], { signal })); check() }
      }
      screen.clear(); await say(spoken(n))
    }
    const fresh = !starsAt(progress, stall.id).length, key = stallKey(level, stall.id); if (!progress.more.includes(key)) progress.more.push(key); save()
    strike(); screen.activity(null); world.pose('cheer'); colour(); return fresh
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e } finally { table!?.end(); strike(); screen.activity(null) }
}
