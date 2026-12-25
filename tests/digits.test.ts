import { describe, expect, it } from 'vitest'
import { DIGITS, DIGITS_ALSO, readDigit } from '../src/activities/digits'
import { smooth, strokesOf, Tracer, type Pt } from '../src/activities/strokes'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const ALL = [...'0123456789'], lines = (d: string) => strokesOf(`d${d}`).map(smooth)
const write = (t: Tracer, strokes: Pt[][]) => { for (const s of strokes) { for (const p of s) t.move(p); t.lift() } return t.done }

describe('tracing digits', () => {
  it.each(ALL)('%s: accepted along its strokes, also with a shaky or fast finger', d => {
    for (const guided of [false, true]) for (const every of [1, 5]) for (let seed = 1; seed <= 25; seed++) {
      const r = seeded(seed), t = new Tracer(`d${d}`, !guided)
      expect(write(t, lines(d).map(s => s.filter((_, i) => i % every === 0 || i === s.length - 1).map(([x, y]) => [x + (r() - 0.5) * 8, y + (r() - 0.5) * 8] as Pt))), `${every} ${seed}`).toBe(true)
    }
  })
  it.each(Object.entries(DIGITS_ALSO).flatMap(([d, ways]) => ways.map((w, i) => [d, i, w] as const)))('%s: other way %i counts when she writes alone', (d, _i, way) => expect(write(new Tracer(`d${d}`), way.map(smooth))).toBe(true))
  it('no digit is accepted as another one', () => {
    const wrong: string[] = []
    for (const t of ALL) for (const d of ALL) if (t !== d) for (const way of [DIGITS[d], ...DIGITS_ALSO[d] ?? []]) if (write(new Tracer(`d${t}`), way.map(smooth))) wrong.push(`${d} as ${t}`)
    expect(wrong).toEqual([])
  })
  it('stays inside the page', () => { for (const d of ALL) for (const [x, y] of lines(d).flat()) { expect(x).toBeGreaterThan(8); expect(x).toBeLessThan(92); expect(y).toBeGreaterThan(8); expect(y).toBeLessThan(92) } })
})
describe('reading a digit from an empty page', () => {
  /** Another size and place, a little slanted, narrower or wider, with a shaky finger. */
  const childish = (way: Pt[][], r: () => number) => {
    const k = 0.45 + r() * 0.7, wide = 0.8 + r() * 0.45, slant = (r() - 0.5) * 0.36, dx = r() * 20, dy = r() * 20, w = 2.5
    return way.map(s => smooth(s).filter((_, i, a) => i % 2 === 0 || i === a.length - 1).map(([x, y]) => [dx + (x * wide - y * slant) * k + (r() - 0.5) * w, dy + y * k + (r() - 0.5) * w] as Pt))
  }
  it.each(ALL)('%s is read in many hands', d => {
    let right = 0, surelyWrong = 0, n = 0
    for (const way of [DIGITS[d], ...DIGITS_ALSO[d] ?? []]) for (let seed = 1; seed <= 40; seed++) { const x = readDigit(childish(way, seeded(seed * 31)))!; n++; if (x.digit === Number(d)) right++; else if (x.sure) surelyWrong++ }
    expect(right / n).toBeGreaterThan(0.95); expect(surelyWrong / n).toBeLessThan(0.02)
  })
  it('a dot, a scribble and nothing are not surely a digit', () => {
    expect(readDigit([])).toBeNull(); expect(readDigit([[[50, 50], [51, 50]]])).toBeNull()
    for (let s = 1; s < 12; s++) { const r = seeded(s * 7); expect(readDigit([Array.from({ length: 40 }, () => [r() * 100, r() * 100] as Pt)])!.sure).toBe(false) }
  })
})
