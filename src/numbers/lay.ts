import type { Line } from '../audio/voice'
import type { Task } from './content'
import { spoken } from './plan'
import type { Piece, Table, TraySpec } from './table'

/** The objects of an exercise: how they lie on the trays, and how they show the way to the answer. Above twenty, a crate holds ten. */
export const RED = '#e8403f', BLUE = '#3f7df5', WOOD = '#d9a05c'
export const crateOf = (what: string) => `argaz_${what}`
/** How an exercise is laid out: one by one, across a full ten, or in crates of ten. `big`: always in crates. */
export const styleOf = (t: Task, big = false): 'ones' | 'ten' | 'crates' => {
  const top = t.kind === 'add' ? t.a + t.b : t.kind === 'compare' ? Math.max(t.a, t.b) : t.a
  return big || top > 20 || (t.kind === 'compare' && top > 10) ? 'crates' : top > 10 ? 'ten' : 'ones'
}
interface Tools { table(): Table; say(lines: Line[]): Promise<void>; wait(ms: number): Promise<void>; chime(n: number): void; /** this stall counts in crates */ big: boolean }

export function layer({ table, say, wait, chime, big }: Tools) {
  /** Two trays: side by side on a wide screen, one above the other on a tall one. */
  function two(ids: [string, string], specs: [Omit<TraySpec, 'at'>, Omit<TraySpec, 'at'>], y = 0, h = 1) {
    const tall = innerHeight > innerWidth
    ids.forEach((id, i) => table().tray(id, { ...specs[i], at: tall ? [0, y + h * i / 2, 1, h / 2] : [i / 2, y, 0.5, h] }))
  }
  const fill = (what: string, tray: string, n: number, from = 0) => Array.from({ length: n }, (_, i) => table().put(what, tray, from + i))
  /** A number as crates and single ones, together on one tray. */
  const number = (what: string, tray: string, n: number) => { const tens = Math.floor(n / 10); fill(crateOf(what), tray, tens); fill(what, tray, n % 10, tens) }
  const size = (n: number) => Math.floor(n / 10) + n % 10
  const isCrate = (p: Piece) => p.thing.startsWith('argaz_'), worth = (p: Piece) => isCrate(p) ? 10 : 1

  function lay(t: Task, what: string) {
    const T = table(), { kind, a, b } = t, style = styleOf(t, big); T.clear(); T.visible = true
    if (kind === 'compare') {
      const n = style === 'ones' ? Math.max(a, b) : Math.max(size(a), size(b)), rows = Math.max(1, Math.ceil(n / 5))
      two(['a', 'b'], [{ cols: 5, rows, colour: RED }, { cols: 5, rows, colour: BLUE }])
      if (style === 'ones') { fill(what, 'a', a); fill(what, 'b', b) } else { number(what, 'a', a); number(what, 'b', b) }
    } else if (kind === 'add' && style === 'ones') {
      const big = Math.max(a, b), cols = big > 4 ? 5 : Math.max(2, big), rows = Math.max(1, Math.ceil(big / cols))
      T.tray('a', { at: [0, 0, 0.5, 0.5], cols, rows, colour: RED }); T.tray('b', { at: [0.5, 0, 0.5, 0.5], cols, rows, colour: BLUE }); T.tray('all', { at: [0, 0.5, 1, 0.5], cols: 5, rows: 2, colour: WOOD })
      fill(what, 'a', a); fill(what, 'b', b)
    } else if (kind === 'add' && style === 'ten') {
      two(['a', 'b'], [{ cols: 5, rows: 2, colour: RED }, { cols: 5, rows: 2, colour: BLUE }]); fill(what, 'a', a); fill(what, 'b', b)
    } else if (kind === 'add') {
      const rows = Math.max(1, Math.ceil(Math.max(size(a), size(b)) / 5)), ones = a % 10 + b % 10 > 0
      T.tray('a', { at: [0, 0, 0.5, 0.45], cols: 5, rows, colour: RED }); T.tray('b', { at: [0.5, 0, 0.5, 0.45], cols: 5, rows, colour: BLUE }); number(what, 'a', a); number(what, 'b', b)
      T.tray('all', { at: [0, 0.45, ones ? 0.5 : 1, 0.55], cols: 5, rows: 2, colour: WOOD }); if (ones) T.tray('ones', { at: [0.5, 0.45, 0.5, 0.55], cols: 5, rows: 2, colour: WOOD })
    } else if (style === 'ones') {
      T.tray('all', { at: [0, 0, 1, 1], cols: 5, rows: a > 5 ? 2 : 1, colour: WOOD }); fill(what, 'all', a)
    } else if (style === 'ten') {
      two(['all', 'ones'], [{ cols: 5, rows: 2, colour: WOOD }, { cols: 5, rows: 2, colour: WOOD }]); fill(what, 'all', 10); fill(what, 'ones', a - 10)
    } else {
      const ones = a % 10 > 0 || b % 10 > 0, spec = { cols: 5, rows: 2, colour: WOOD }
      if (ones) two(['all', 'ones'], [spec, spec]); else T.tray('all', { ...spec, at: [0, 0, 1, 1] })
      fill(crateOf(what), 'all', Math.floor(a / 10)); fill(what, 'ones', a % 10)
    }
  }
  /** Everything that is there now, the crates first. */
  const there = () => [...table().in('all'), ...table().in('ones')]
  /** Counts aloud. A full ten is said at once, and counted on from there. */
  async function count() {
    const all = there(); if (!all.length) return say(spoken(0))
    let n = 0
    if (!all.some(isCrate) && all.length > 10) { for (const p of all.splice(0, 10)) p.hop = 1; n = 10; await say(spoken(10)) }
    for (const p of all) { p.hop = 1; n += worth(p); await say(spoken(n)) }
  }
  /** Ten single ones become one crate. */
  async function pack(what: string) {
    const ten = table().in('ones').slice(0, 10), slot = table().free('all'); chime(4); for (const p of ten) table().move(p, 'all', slot); await wait(500)
    for (const p of ten) { p.gone = true; p.size = 0 }
    table().put(crateOf(what), 'all', slot).hop = 1; table().in('ones').forEach((p, i) => { p.slot = i }); await wait(400)
  }
  /** One crate is opened: ten single ones. */
  async function open(what: string) { const p = table().in('all').filter(isCrate).pop(); if (!p) return; p.gone = true; p.size = 0; chime(4); for (const o of fill(what, 'ones', 10)) o.hop = 1; await wait(700) }
  /** Moves one piece of the exercise to the big trays and gives how much lies there now. */
  const join = (p: Piece, crates: boolean) => { table().move(p, crates && !isCrate(p) ? 'ones' : 'all'); return there().reduce((n, x) => n + worth(x), 0) }

  /** After a mistake, or when she asks: the objects show how it goes. */
  async function show(t: Task, what: string) {
    lay(t, what); const T = table(), { kind, a, b } = t, style = styleOf(t, big); await wait(600)
    if (kind === 'compare') {
      if (style === 'crates') { for (const [id, n] of [['a', a], ['b', b]] as const) { for (const p of T.in(id)) p.hop = 1; await say(spoken(n)) } return }
      // One against one: what is left over is what there is more of.
      const x = T.in('a'), y = T.in('b'), n = Math.min(a, b); for (let i = 0; i < n; i++) { x[i].hop = y[i].hop = 1; await say(spoken(i + 1)) }
      for (const p of [...x, ...y].filter(p => p.slot >= n)) { p.hop = 1; chime(3) } return wait(700)
    }
    if (kind === 'add' && style === 'ten') { await say(['say_n_ten']); let n = a; for (const p of T.in('b')) { if (n < 10) T.move(p, 'a', n); else p.hop = 1; await say(spoken(++n)) } return }
    if (kind === 'add') {
      const crates = [...T.in('a'), ...T.in('b')].filter(isCrate), ones = [...T.in('a'), ...T.in('b')].filter(p => !isCrate(p))
      for (const p of [...crates, ...ones]) { const n = join(p, style === 'crates'); await say(spoken(n)); if (T.in('ones').length === 10) await pack(what) }
      return
    }
    if (kind === 'sub') {
      const drop = async (p: Piece) => { p.gone = true; chime(1); await wait(300) }
      if (style === 'crates') { for (let i = 0; i < Math.floor(b / 10); i++) await drop(T.in('all').at(-1)!); for (let i = 0; i < b % 10; i++) { if (!T.in('ones').length) await open(what); await drop(T.in('ones').at(-1)!) } }
      else for (const p of there().slice(a - b)) await drop(p)
      await wait(400)
    }
    await count()
  }
  /** What is left moves together, so that it can be seen at a glance. */
  const tidy = () => { const T = table(), all = there(); if (all.some(isCrate) || T.in('ones').some(isCrate)) { for (const id of ['all', 'ones']) T.in(id).forEach((p, i) => { p.slot = i; p.hop = 0.6 }) } else all.forEach((p, i) => T.move(p, i < 10 ? 'all' : 'ones', i % 10)) }
  return { lay, show, tidy, two, fill, worth, join }
}
