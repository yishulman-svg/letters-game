import { describe, expect, it } from 'vitest'
import { LINES } from '../src/content/lines'
import { answer, newItem } from '../src/learning/mastery'
import { emptyProgress, Keeper, KEY, loadProgress, startOver } from '../src/learning/store'
import { NUMBER_LINES, OPEN, STALLS, stallKey } from '../src/numbers/content'
import { frame, jumps, line, pin, strip, blocks, draw } from '../src/numbers/card'
import { styleOf } from '../src/numbers/lay'
import { canMake } from '../src/world/things'
import { answerOf, coloured, itemOf, nameOf, nextStall, options, placesNear, pool, question, sayNumber, solved, starsAt, taskOf, tasks, written } from '../src/numbers/plan'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const IDS = STALLS.map(s => s.id), LEVELS = [1, 2, 3], every = IDS.flatMap(s => LEVELS.map(l => [s, l] as const)), known = new Set(LINES.map(l => l.id))
const TOP: Record<string, number> = { apples: 5, bakery: 10, baskets: 10, doves: 10, scales: 100, crates: 20, flowers: 20, icecream: 20, store: 100, train: 100 }
class Shelf { m = new Map<string, string>(); get length() { return this.m.size } key(i: number) { return [...this.m.keys()][i] ?? null } getItem(k: string) { return this.m.get(k) ?? null } setItem(k: string, v: string) { this.m.set(k, v) } removeItem(k: string) { this.m.delete(k) } }

describe('exercises', () => {
  it.each(every)('%s, level %i: all are right and in range', (s, l) => {
    const all = pool(s, l); expect(all.length).toBeGreaterThan(4); expect(new Set(all.map(itemOf)).size).toBe(all.length)
    for (const t of all) {
      const r = answerOf(t); expect(r, itemOf(t)).toBeGreaterThanOrEqual(0); expect(Math.max(t.a, t.b, r), itemOf(t)).toBeLessThanOrEqual(TOP[s])
      if (t.kind === 'add') expect(r).toBe(t.a + t.b); if (t.kind === 'sub') { expect(r).toBe(t.a - t.b); expect(t.b).toBeLessThanOrEqual(t.a) } if (t.kind === 'compare') expect(t.a).not.toBe(t.b)
      expect(taskOf(itemOf(t))).toEqual(t)
    }
  })
  it('each level adds something to the one before', () => { for (const s of ['baskets', 'doves', 'scales', 'flowers', 'icecream', 'store', 'train']) for (const l of [2, 3]) { const before = new Set(pool(s, l - 1).map(itemOf)); if (!(['store', 'icecream'].includes(s) && l === 3)) expect(pool(s, l).some(t => !before.has(itemOf(t))), s + l).toBe(true) } })
  it('crossing ten: always in the flowers and ice cream, and in the train only at the end', () => {
    for (const l of LEVELS) { for (const t of pool('flowers', l)) expect(t.a + t.b).toBeGreaterThan(10); for (const t of pool('icecream', l)) { expect(t.a).toBeGreaterThan(10); expect(t.a - t.b).toBeLessThan(10) } }
    for (const l of [1, 2]) for (const t of pool('train', l)) if (t.b % 10) expect(t.kind === 'add' ? t.a % 10 + t.b : t.a % 10 - t.b, itemOf(t)).toSatisfy((x: number) => t.kind === 'add' ? x < 10 : x >= 0)
    expect(pool('train', 3).some(t => t.kind === 'add' && t.a % 10 + t.b % 10 > 10)).toBe(true)
  })
  it('stories are exercises of their own stall, and end in the number that is told', () => { for (const s of STALLS) { expect(s.tales.length).toBeGreaterThan(1); for (const t of s.tales) { expect(known.has(t.line), t.line).toBe(true); expect(LEVELS.some(l => pool(s.id, l).some(x => itemOf(x) === itemOf(t.task))) || s.id === 'store', t.line).toBe(true) } } })
  it('a lesson: as many as asked, no repeats, and what was missed comes first', () => {
    for (const [s, l] of every) for (let seed = 1; seed < 15; seed++) { const ts = tasks(s, l, 4, { items: {} }, '2026-01-01', seeded(seed)); expect(ts).toHaveLength(4); expect(new Set(ts.map(itemOf)).size).toBe(4) }
    const missed = { 'n_3+4': answer(newItem('n_3+4'), false, '2026-01-01'), 'n_9-2': answer(newItem('n_9-2'), false, '2026-01-01') }
    expect(itemOf(tasks('baskets', 2, 3, { items: missed }, '2026-01-02', seeded(3))[0])).toBe('n_3+4')
    expect(tasks('baskets', 2, 3, { items: missed }, '2026-01-02', seeded(3), ['n_3+4']).map(itemOf)).not.toContain('n_3+4')
  })
})
describe('answers to choose from', () => {
  it.each(every)('%s, level %i: one right answer, all different, none impossible', (s, l) => {
    const all = pool(s, l), r = seeded(l + 5)
    for (const t of all.length > 400 ? all.filter((_, i) => i % 7 === 0) : all) for (const n of t.kind === 'compare' ? [2] : [3, 4]) {
      const o = options(t, n, r); expect(o).toHaveLength(n); expect(new Set(o).size).toBe(n); expect(o.filter(x => x === answerOf(t))).toHaveLength(1); for (const x of o) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(100) }
    }
  })
  it('offers mistakes that are really made', () => {
    const seen = (t: Parameters<typeof options>[0]) => { const s = new Set<number>(); for (let i = 1; i < 60; i++) options(t, 4, seeded(i)).forEach(x => s.add(x)); return s }
    expect(seen({ kind: 'count', a: 13, b: 0 })).toContain(12); expect(seen({ kind: 'sub', a: 7, b: 3 })).toContain(10); expect(seen({ kind: 'count', a: 46, b: 0 })).toContain(64); expect([...seen({ kind: 'add', a: 30, b: 20 })].every(x => x % 10 === 0)).toBe(true)
  })
})
describe('what is shown', () => {
  it('places on the line to 100 can be told apart by eye', () => { for (let n = 21; n < 100; n++) for (let k = 1; k < 6; k++) { const o = placesNear(n, seeded(k)); expect(o, String(n)).toHaveLength(3); expect(o[0]).toBe(n); for (const a of o) for (const b of o) if (a !== b) expect(Math.abs(a - b)).toBeGreaterThanOrEqual(18) } })
  it('comparing and neighbours take turns in one lesson', () => { for (const l of LEVELS) for (let k = 1; k < 20; k++) expect(new Set(tasks('scales', l, 4, { items: {} }, '2026-01-01', seeded(k)).map(t => t.kind)).size).toBe(2) })
  it('pictures have the right number of things, and never write the answer', () => {
    const n = (x: string, r: RegExp) => (x.match(r) ?? []).length, says = (x: string, v: number) => new RegExp(`>${v}</text>`).test(x)
    for (const [s, l] of every) for (const t of pool(s, l).filter((_, i, a) => a.length < 200 || i % 11 === 0)) {
      for (const o of [true, false]) expect(draw(t, o)).toMatch(/^<svg/)
      const r = answerOf(t), big = Math.max(t.a, r) > 20
      if (t.kind === 'order') { expect(says(strip(t), r), itemOf(t)).toBe(false); expect(says(strip(t, true, r, true), r)).toBe(true) }
      if ((t.kind === 'add' || t.kind === 'sub') && !big) { expect(n(frame(t), /<circle/g)).toBe(t.kind === 'add' ? r : t.a); if (t.b < 10) { expect(n(line(t), /fill="none"/g)).toBe(t.b); expect(says(line(t), r), itemOf(t)).toBe(false); expect(line(t)).not.toMatch(/cx="-/) } }
      if (big && t.kind !== 'compare' && t.kind !== 'order') { const all = t.kind === 'add' ? t.a + t.b : t.a, tens = Math.floor(t.a / 10) + (t.kind === 'add' ? Math.floor(t.b / 10) : 0); expect(n(blocks(t), /<rect/g)).toBe(tens * 10 + (all - tens * 10)); if (t.kind !== 'count') expect(n(jumps(t), /fill="none"/g)).toBe(Math.floor(t.b / 10) + t.b % 10) }
    }
    expect(pin(37)).not.toContain('>37<')
  })
  it('shows the correct number of crossed and remaining squares after borrowing', () => {
    const subtractions = pool('train', 3).filter(t => t.kind === 'sub')
    expect(subtractions.some(t => t.a === 32 && t.b === 7)).toBe(true)
    for (const t of subtractions) {
      const svg = draw(t, false)
      const cells = svg.match(/<rect\b[^>]*>/g) ?? []
      const crossed = cells.filter(c => c.includes('opacity=')).length
      expect(cells.length, itemOf(t)).toBe(t.a)
      expect(crossed, itemOf(t)).toBe(t.b)
      expect(cells.length - crossed, itemOf(t)).toBe(t.a - t.b)
      const width = Number(svg.match(/viewBox="0 0 (\d+) /)?.[1])
      const right = Math.max(...cells.map(c => Number(c.match(/ x="(\d+)"/)?.[1]) + Number(c.match(/ width="(\d+)"/)?.[1])))
      expect(right, itemOf(t)).toBeLessThanOrEqual(width)
    }
  })
  it('every object and its crate can be made, and exercises fit their trays', () => {
    for (const s of STALLS) for (const w of [...s.things, ...s.tales.map(t => t.thing)]) { expect(canMake(w), w).toBe(true); if (['scales', 'crates', 'store', 'train'].includes(s.id)) expect(canMake(`argaz_${w}`), w).toBe(true) }
    for (const [s, l] of every) for (const t of pool(s, l).filter(t => t.kind !== 'order')) { const k = styleOf(t, ['store', 'train'].includes(s)); if (k === 'ten' && t.kind === 'add') expect(Math.max(t.a, t.b)).toBeLessThanOrEqual(10); if (k === 'ones') expect(Math.max(t.a, t.b, answerOf(t))).toBeLessThanOrEqual(10) }
  })
})
describe('speaking', () => {
  it('every number up to a hundred is said from lines that exist', () => { const names = new Set<string>(); for (let n = 0; n <= 100; n++) { const ids = sayNumber(n); expect(ids.length).toBeLessThan(3); for (const id of ids) expect(known.has(id), id).toBe(true); names.add(nameOf(n)) } expect(names.size).toBe(101) })
  it('says some by heart', () => { expect(nameOf(7)).toBe('שֶׁבַע'); expect(nameOf(12)).toBe('שְׁתֵּים עֶשְׂרֵה'); expect(nameOf(20)).toBe('עֶשְׂרִים'); expect(nameOf(34)).toBe('שְׁלוֹשִׁים וְאַרְבַּע'); expect(nameOf(82)).toBe('שְׁמוֹנִים וּשְׁתַּיִם'); expect(nameOf(100)).toBe('מֵאָה') })
  it('questions and answers use only lines that exist, and are written from left to right', () => {
    for (const [s, l] of every) for (const t of pool(s, l).slice(0, 60)) for (const x of [...question(t), ...solved(t)]) expect(known.has(typeof x === 'string' ? x : x.id)).toBe(true)
    expect(written({ kind: 'sub', a: 5, b: 2 })).toBe('5 − 2')
  })
  it('all Hebrew has its vowel marks', () => { for (const [, rows] of NUMBER_LINES) for (const [id, text] of rows) for (const w of text.split(/[\s,.:!?]+/).filter(w => w.length > 1)) expect(w, id).toMatch(/[\u05B0-\u05BC\u05C7]/) })
})
describe('what is kept', () => {
  it('an old save loads as before and gets the first level in numbers', () => {
    const s = new Shelf(); s.setItem(KEY, JSON.stringify({ v: 1, done: ['ב'], items: {}, more: ['2ב'], recent: [], level: 3, since: 0 }))
    const p = loadProgress(s); expect(p).toMatchObject({ done: ['ב'], more: ['2ב'], level: 3, numbers: 1 })
  })
  it('keeps the level and exercises, and starting over clears both worlds', () => {
    const s = new Shelf(), p = loadProgress(s), k = new Keeper(p, s); p.numbers = 3; p.more.push('n1_doves'); p.items['n_5-2'] = answer(newItem('n_5-2'), true, '2026-01-01'); k.save()
    expect(loadProgress(s)).toMatchObject({ numbers: 3, more: ['n1_doves'], level: 1 }); expect(loadProgress(s).items['n_5-2'].days).toBe(1)
    startOver(s, 9); expect(loadProgress(s)).toEqual(emptyProgress(9))
  })
  it('stars, colour and the next stall', () => {
    const p = { more: ['n1_apples', 'n2_apples', '2ב', 'm_kamatz'], numbers: 1 }; expect(starsAt(p, 'apples')).toEqual([1, 2]); expect(coloured(p)).toEqual(['apples']); expect(nextStall(p)).toBe('bakery')
    p.more.push(...OPEN.map(id => stallKey(2, id))); expect(nextStall(p)).toBe('bakery'); p.numbers = 2; expect(nextStall(p)).toBeUndefined()
  })
})
