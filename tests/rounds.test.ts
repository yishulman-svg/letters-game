import { describe, expect, it } from 'vitest'
import { answer, newItem } from '../src/learning/mastery'
import { NUMBER_LINES } from '../src/numbers/content'
import { answerOf, itemOf, options } from '../src/numbers/plan'
import { bingoTasks, envelopeTasks, journey, sorted, spin, wheelFor } from '../src/numbers/rounds'
import { stoneAt, STREET } from '../src/world/street'

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647
const LEVELS = [1, 2, 3], SEEDS = Array.from({ length: 60 }, (_, i) => i * 7919 + 3)
describe('the path of a hundred', () => {
  it.each(LEVELS)('level %i: always reaches the flag exactly, in a sensible number of turns', level => {
    for (const s of SEEDS) {
      const r = seeded(s), { from, to } = journey(level, r); let n = from, turns = 0
      expect(from).toBeGreaterThan(0); expect(to).toBeLessThanOrEqual(100)
      while (n < to) {
        const w = wheelFor(level, to - n), k = spin(w, to - n, r); expect(w).toContain(k); expect(new Set(w).size).toBe(w.length); expect(k).toBeGreaterThan(0); expect(n + k).toBeLessThanOrEqual(to)
        const o = options({ kind: 'add', a: n, b: k }, 3, r); expect(o).toContain(n + k); expect(new Set(o).size).toBe(3); expect(Math.max(...o)).toBeLessThanOrEqual(100)
        n += k; expect(++turns).toBeLessThan(19)
      }
      expect(n).toBe(to)
    }
  })
  it('every stone can be stood on', () => { for (let n = 1; n <= 100; n++) expect(STREET.inside(...stoneAt(n))).toBe(true) })
})
describe('bingo of exercises', () => {
  it.each(LEVELS)('level %i: eight different answers, both adding and taking away', level => {
    for (const s of SEEDS) { const ts = bingoTasks(level, seeded(s)); expect(ts).toHaveLength(8); expect(new Set(ts.map(answerOf)).size).toBe(8); const adds = ts.filter(t => t.kind === 'add').length; expect(adds).toBeGreaterThan(1); expect(adds).toBeLessThan(7); for (const t of ts) { expect(Math.max(t.a, answerOf(t))).toBeLessThanOrEqual([10, 20, 100][level - 1]); expect(answerOf(t)).toBeGreaterThanOrEqual(0) } }
  })
})
describe('envelopes of exercises', () => {
  const miss = (id: string) => answer(newItem(id), false, '2026-01-01')
  it.each(LEVELS)('level %i: five different exercises, also on the first day', level => { for (const s of SEEDS) { const ts = envelopeTasks({}, level, '2026-01-01', seeded(s)); expect(new Set(ts.map(itemOf)).size).toBe(5) } })
  it('missed ones come first, and some are always new', () => {
    const items = Object.fromEntries(['n_3+4', 'n_9-2', 'n_8+5', 'n_7', 'n_5?3', 'n_6-1'].map(id => [id, miss(id)]))
    for (const s of SEEDS) { const ids = envelopeTasks(items, 2, '2026-01-02', seeded(s)).map(itemOf); expect(ids.slice(0, 3).every(id => id in items)).toBe(true); expect(ids.slice(3).some(id => id in items)).toBe(false); expect(ids).not.toContain('n_7') }
  })
  it('counts only exercises, in the right envelope', () => {
    const good = answer(answer(newItem('n_2+2'), true, '2026-01-01'), true, '2026-01-03'); expect(sorted({ 'n_2+2': good, 'n_3+4': miss('n_3+4'), 'n_7': miss('n_7'), word_dag: miss('word_dag') })).toEqual({ practise: 1, mastered: 1 })
  })
})
it('every line the games speak exists', async () => {
  const known = new Set((await import('../src/content/lines')).LINES.map(l => l.id)), code = Object.values(import.meta.glob(['../src/numbers/*.ts', '../src/ui/guide.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n')
  for (const m of code.matchAll(/'((?:say|game|track|bingo|help|tab)_[a-z_0-9]+)'/g)) expect(known.has(m[1]), m[1]).toBe(true)
  expect(NUMBER_LINES.at(-1)![1].length).toBeGreaterThan(10)
})
