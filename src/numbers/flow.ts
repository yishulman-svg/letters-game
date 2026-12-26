import { asked, type Line } from '../audio/voice'
import { craft, Left, type Setting } from '../activities/craft'
import type { Step } from '../ui/screen'
import type { Place } from '../world/map'
import { showHow } from '../ui/how'
import { draw, pin, SIGNS, strip, SumCard } from './card'
import { read, warmUp } from '../activities/reader'
import { STALLS, stallKey, type Task } from './content'
import { BLUE, crateOf, layer, styleOf, WOOD } from './lay'
import { alike, answerOf, itemOf, mixed, options, placesNear, question, sayNumber, solved, spoken, starsAt, tasks } from './plan'
import { Table, type Piece } from './table'
import { tell } from './tales'

/** `here`: a pin on the line up to 100 */
type Look = 'objects' | 'picture' | 'find' | 'digits' | 'here'
const STEPS: Step[][] = [['story', 'do', 'solve', 'trace'], ['story', 'solve', 'trace'], ['story', 'solve']]
/** The story told last in each stall, so that the next visit tells another one. */
const told = new Map<string, string>()

/** One stall: a story, moving and counting, exercises, and writing. Ends quietly if she leaves. True when it is the first time. */
const FRUIT = ['tapuach', 'banana', 'tut', 'avatiach', 'tapuz', 'agas']
export async function playStall(setting: Setting, place: Place, level: number, colour: () => void): Promise<boolean> {
  const { world, voice, screen, progress, save, signal } = setting, stall = STALLS.find(s => s.id === place.id)!, steps = STEPS[level - 1]
  warmUp(); const tools = craft(setting), { add, every, check, wait, say, explain, bravo, scene, skipped, attempt, strike, today } = tools
  let card: SumCard, table: Table
  const newCard = () => card = new SumCard(screen, signal)
  const newTable = () => { table?.end(); return table = new Table(world.camera, add, every, () => card.top, signal) }
  const next = async () => { const a = await card.next().catch(() => { throw new Left() }); check(); return a }
  const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

  const big = ['store', 'train'].includes(stall.id), { lay, show, tidy, two, fill, worth, join } = layer({ table: () => table, say, wait, chime: n => { if (!skipped()) voice.chime(n) }, big })

  // ---- one exercise, until it is right
  let mouth = false, green = false // the rule of the sign, and what the green button is for, were told in this visit
  /** Says what the answer was, and whether she looked at the objects before she answered. */
  async function solve(t: Task, look: Look, what: string, intro?: Line[], laid = false): Promise<{ answer: number; looked: boolean }> {
    const { kind, a, b, ask } = t, bare = kind === 'count', pair = kind === 'compare', row = kind === 'order', sign = pair && ask === 'sign'
    const right = answerOf(t), go = attempt(itemOf(t)), names = sign ? new Map(SIGNS.map(([x, n]) => [n as number, x as string])) : undefined
    const lines: Line[] = intro ?? (sign ? [...(mouth ? [] : ['say_n_mouth']), 'say_n_sign'] : look === 'here' ? ['say_n_here'] : look === 'find' ? ['say_n_find', ...sayNumber(a).map(id => asked(id))] : look === 'digits' && bare ? ['say_n_number', ...sayNumber(a).map(id => asked(id))] : question(t)); if (sign) mouth = true
    let left: number[] = sign ? SIGNS.map(x => x[1]) : look === 'here' ? placesNear(a) : options(t, look === 'objects' ? 3 : 4), write = !pair && (look === 'digits' || (bare && level === 3)), unread = 0, helped = false, looked = false; const other = Math.random() < 0.5
    newCard(); if (!laid) newTable().visible = false
    const pose = () => {
      card.exercise(bare || row || (pair && !sign) ? null : t, true, sign); card.draw(row ? strip(t, look !== 'digits' || helped) : helped ? null : look === 'here' ? pin(a) : look === 'picture' ? draw(t, other) : null)
      const pad = write ? card.page(right) : (card.choices(left, pair, names), null)
      if (look !== 'objects' && !helped && !(bare && (look === 'find' || look === 'digits'))) card.offerHelp()
      return pad
    }
    let pad = pose()
    if (look === 'objects' && !laid && !row) lay(t, what)
    if (import.meta.env.DEV) Object.assign(window, { ANSWER: right })
    void voice.say(write && !green ? [...lines, 'say_n_ready'] : lines, { signal }); if (write) green = true
    for (;;) {
      const got = await next()
      if (got === right) break
      voice.hush()
      if (got === 'unclear') {
        // Her writing was not read: that says nothing about the answer. After three times she chooses instead.
        if (++unread > 2) { write = false; newCard(); pad = pose(); void voice.say(lines, { signal }) } else { pad?.wipe(); void voice.say(['say_n_unclear'], { signal }) }
        continue
      }
      if (got === 'help') looked = true
      else { go.miss(); left = left.filter(x => x !== got); card.wrong(got); if (left.length < 2) left = [right] }
      await explain(async () => {
        if (got !== 'help') await say([sign ? 'say_n_mouth' : 'say_n_together'])
        helped = true; newCard()
        if (row) { // the numbers are counted up to the empty place
          const from = Math.max(0, Math.min(a, right) - 2); for (let n = from; n <= Math.max(a, right); n++) { if (n === right) { if (b > 0) break; continue } card.draw(strip(t, true, n)); await say(spoken(n)) }
          await wait(300)
        } else { if (!table || !table.visible) newTable(); card.exercise(bare || (pair && !sign) ? null : t, true, sign); await show(t, what) }
      })
      newCard(); pad = pose(); void voice.say(look === 'here' ? lines : bare ? ['say_n_many'] : lines, { signal })
    }
    if (write) voice.chime(3); card!.right(right, names?.get(right)); voice.chime(4); if (row) card!.draw(strip(t, true, right, true))
    if (look === 'objects' || helped) for (const id of ['all', 'ones']) for (const p of table.in(id)) p.hop = 1
    const hand = write ? card!.hand : []
    looked ? go.shown() : go.pass(); await bravo(async () => { await say(sign && !right ? ['say_n_equal'] : pair ? spoken(right) : solved(t)); await wait(350) }); table.end(); strike(); screen.clear(); await penmanship(hand); return { answer: right, looked }
  }
  /** After a right answer: a kind word about the writing, or one digit to look at again. It never changes the answer, and she may go on at once. */
  const shownHow = new Set<number>(); let praised = false
  async function penmanship(hand: SumCard['hand']) {
    if (!hand.length) return
    const better = (['turn', 'way', 'shape'] as const).flatMap(n => hand.filter(h => h.read.note === n && !shownHow.has(h.read.digit)))[0]
    if (!better) { if (!praised && hand.every(h => !h.read.note)) { praised = true; await say(['pen_neat']) } return }
    if (shownHow.size > 1) return // twice in a visit is enough
    const { digit, note } = better.read; shownHow.add(digit); void voice.say([`pen_${note!}` as Line], { signal })
    if (!await showHow(screen, signal, `d${digit}`, better.lines, note!).catch(() => { throw new Left() })) { voice.hush(); return screen.clear() }
    newCard(); card.exercise(null); card.page(digit); void voice.say([...spoken(digit), 'say_n_write'], { signal }); await next(); voice.hush()
    const now = card.hand[0]?.read; screen.clear(); if (now?.digit === digit && !now.note) voice.chime(4); await say([now?.digit === digit && !now.note ? 'pen_better' : 'pen_try'])
  }

  // ---- moving and counting
  /** "Put seven on the tray." She moves as many as she thinks and says when she is ready.
   *  From 11 to 20 a full ten is already there. In the store she puts whole crates. `same`: as many as on the other tray. */
  async function put(n: number, what: string, same = false) {
    const go = attempt(itemOf({ kind: 'count', a: n, b: 0 })), unit = big ? 10 : 1, base = !big && n > 10 ? 10 : 0, goal = (n - base) / unit, top = stall.id === 'apples' ? 5 : 10, many = Math.min(10, goal + 2 + Math.floor(Math.random() * 2)), piece = big ? crateOf(what) : what, ask: Line[] = same ? ['say_n_same'] : ['say_n_put', ...spoken(n)]; let misses = 0
    newCard(); newTable(); card.exercise(same ? null : { kind: 'count', a: n, b: 0 }, false); card.ready(); table.goal = goal
    const tray = { cols: 5, rows: top / 5, colour: place.tint }
    table.tray('heap', { at: [0, 0, 1, base || same ? 0.36 : 0.5], cols: 5, rows: many > 5 ? 2 : 1, colour: WOOD, bare: true })
    if (base || same) { two(['full', 'all'], [{ cols: 5, rows: 2, colour: same ? BLUE : WOOD }, tray], 0.36, 0.64); fill(what, 'full', base || n) } else table.tray('all', { ...tray, at: [0, 0.5, 1, 0.5] })
    fill(piece, 'heap', many); const now = () => table.in('all').length, count = async () => { if (base) { for (const p of table.in('full')) p.hop = 1; await say(spoken(10)) } for (const [i, p] of table.in('all').entries()) { p.hop = 1; await say(spoken(base + unit * (i + 1))) } }
    void voice.say([...ask, 'say_n_ready'], { signal })
    for (;;) {
      const done = next().then(() => null), got = await Promise.race([done, table.touch(p => p.tray !== 'full')])
      check()
      if (got) {
        if (got.tray === 'heap') { if (now() < top) { table.move(got, 'all'); void voice.say(spoken(base + unit * now()), { signal }) } else got.hop = 1 }
        else { table.move(got, 'heap'); voice.hush(); voice.chime(0) }
        continue
      }
      table.stop(); voice.hush(); if (now() === goal) break
      go.miss(); misses++
      await explain(async () => {
        await say(['say_n_together']); table.in('all').forEach((p, i) => { p.slot = i })
        if (same) { for (const [i, p] of table.in('full').entries()) { p.hop = 1; await say(spoken(i + 1)) } await wait(400) }
        await count()
        if (misses > 1) { // shown once, then she does it again
          for (const p of table.in('all').slice(goal)) table.move(p, 'heap'); while (now() < goal) table.move(table.in('heap')[0], 'all')
          await wait(500); await count(); await wait(400); for (const p of table.in('all')) table.move(p, 'heap')
        }
      })
      void voice.say(ask, { signal })
    }
    voice.chime(4); for (const p of table.in('all')) p.hop = 1; go.pass(); await bravo(async () => { await say(same ? ['say_n_equal'] : spoken(n)); await wait(300) }); table.end(); strike(); screen.clear()
  }
  /** She brings the two parts together and counts on, or lets some go. Then she says how many. */
  async function act(t: Task, what: string) {
    newCard(); newTable(); card.exercise(t); lay(t, what); const style = styleOf(t, big), adds = t.kind === 'add', ten = adds && style === 'ten', seen = new Set<Piece>(); let n = ten ? t.a : 0
    void voice.say(ten ? ['say_n_ten'] : adds ? ['say_n_join'] : ['say_n_away', ...spoken(t.b)], { signal })
    while (n < (adds ? t.a + t.b : t.b)) {
      const p = await table.touch(x => !seen.has(x) && (ten ? x.tray === 'b' : !adds || x.tray === 'a' || x.tray === 'b')); check(); seen.add(p); n += worth(p)
      if (ten) { if (n <= 10) table.move(p, 'a', n - 1); else p.hop = 1 } else if (adds) join(p, style === 'crates'); else p.gone = true
      void voice.say(spoken(n), { signal })
    }
    await wait(900); if (!adds) tidy()
    await solve(t, 'objects', what, [adds ? 'say_n_all' : 'say_n_left'], true)
  }

  // ---- the lesson
  const praise = async () => { world.pose('cheer'); await say(['yes_1']); world.pose('idle') }
  try {
    screen.tint(place.tint); world.gabiAt([place.stand[0] - 1.2, place.stand[1] + 1.4])
    const tale = pick(stall.tales.filter(x => x.line !== told.get(stall.id))); told.set(stall.id, tale.line)
    const counting = tale.task.kind === 'count', used = [itemOf(tale.task)], { fruit, age } = setting.about ?? {}, things = mixed(stall.things)
    // The fruit she likes comes first, where fruit is counted one by one.
    if (fruit && FRUIT.includes(fruit) && ['apples', 'baskets'].includes(stall.id)) things.splice(0, things.length, fruit, ...things.filter(t => t !== fruit))
    const some = (n: number) => { const ts = tasks(stall.id, level, n, progress, today, Math.random, used); used.push(...ts.map(itemOf)); return ts }
    screen.activity('story', steps); world.gabiAt([setting.at[0] - 2.9, setting.at[1] + 0.7])
    await scene(t => tell(tale, stall.id, { ...tools, ...t, chime: n => voice.chime(n), signal, at: setting.at })); strike()
    const first = tale.task
    const opening = await solve(first, level === 1 || counting ? 'objects' : level === 2 ? 'picture' : 'digits', tale.thing, counting ? ['say_n_many'] : question(first))
    const scales = stall.id === 'scales'
    if (level === 1) {
      screen.activity('do', steps)
      if (scales) for (const [i, n] of mixed([3, 4, 5, 6, 7, 8]).slice(0, 2).entries()) await put(n, things[i % things.length], true)
      else for (const [i, t] of some(2).entries()) { const what = things[i % things.length]; if (counting) await put(t.a, what); else await act(t, what) }
      await praise()
    }
    screen.activity('solve', steps); let last = opening.answer, again = !opening.looked
    // The five apples have only five numbers: when all were used, they come round again.
    let list = some(level === 1 ? 2 : 4); if (list.length < 2) list = tasks(stall.id, level, 3, progress, today)
    // Her own age, once in a while, among the others.
    if (age && list.length > 2 && !list.some(t => t.a === age || t.b === age)) { const mine = tasks(stall.id, level, 30, progress, today, Math.random, used).find(t => (t.a === age || t.b === age) && t.kind !== 'order' && !list.some(x => itemOf(x) === itemOf(t))); if (mine) { list[list.length - 1] = mine; used.push(itemOf(mine)) } }
    // Now and then both sides are the same.
    if (level === 3 && Math.random() < 0.6 && !list.some(t => t.kind === 'compare' && t.a === t.b)) { const i = list.findIndex(t => t.kind === 'compare' && !progress.items[itemOf(t)]); if (i >= 0) list[i] = { ...list[i], b: list[i].a, ask: 'sign' } }
    for (let i = 0; i < list.length; i++) {
      const t = list[i], look: Look = level === 1 ? 'objects' : level === 3 ? 'digits' : !counting ? 'picture' : stall.id === 'store' && i % 3 === 2 ? 'here' : i % 2 ? 'find' : 'picture'
      const { answer, looked } = await solve(t, look, things[i % things.length]); last = answer
      // The objects showed her the way: one more like it, to try on her own.
      if (looked && again) { again = false; const more = alike(t, stall.id, level, used); if (more) { used.push(itemOf(more)); list.splice(i + 1, 0, more) } }
    }
    if (level < 3) {
      screen.activity('trace', steps); world.pose('idle'); const n = counting && stall.id === 'bakery' && level === 1 ? tale.task.a : last
      for (const d of String(n)) { // 11 is written with two ones, and 100 with two zeros
        await say([...spoken(Number(d)), 'say_n_write'])
        for (const guided of level > 1 ? [false] : n > 9 ? [true] : [true, false]) { const { free } = await screen.trace(`d${d}`, guided, signal, k => voice.chime(k), () => void voice.say(['say_n_write'], { signal }), lines => read([lines], [Number(d)]).then(([r]) => !!r?.sure && r.digit === Number(d) && { note: r.note })); check(); if (free) await penmanship([{ lines: free.lines, read: { digit: Number(d), sure: true, note: free.note } }]) }
      }
      screen.clear(); await say(spoken(n))
    }
    const fresh = !starsAt(progress, stall.id).length, key = stallKey(level, stall.id); if (!progress.more.includes(key)) progress.more.push(key); save()
    strike(); screen.activity(null); world.pose('cheer'); colour(); return fresh
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e } finally { table!?.end(); strike(); screen.activity(null) }
}
