import { describe, expect, it } from 'vitest'
import { ALSO, smooth, strokesOf, Tracer, type Pt } from '../src/activities/strokes'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const ALPHABET = [...'אבגדהוזחטיכךלמםנןסעפףצץקרשת'], IDS = ['', 'k'].flatMap(k => ALPHABET.map(l => k + l)), STEPS = [0, 2, -2, 4, -4]
const write = (t: Tracer, strokes: Pt[][]) => { for (const s of strokes) { for (const p of s) t.move(p); t.lift() } return t.done }
const lines = (id: string) => strokesOf(id).map(smooth)
const move = (l: Pt[][], f: (x: number, y: number, i: number) => Pt) => l.map(s => s.map(([x, y], i) => f(x, y, i)))

describe('writing takes a real movement', () => {
  it('taps on the green point never finish a letter, also when the finger trembles a little', () => {
    for (const id of IDS) for (const free of [false, true]) for (const tremble of [0, 1]) {
      const t = new Tracer(id, free); for (let n = 0; n < 120 && !t.done; n++) { const [x, y] = t.strokes[t.stroke][t.reached]; t.move([x, y]); if (tremble) t.move([x + (n % 2 ? 0.7 : -0.7), y]); t.lift() }
      expect(t.done, id).toBe(false)
    }
  })
  it('a tiny movement is not a short letter', () => { for (const free of [false, true]) expect(write(new Tracer('kי', free), [[[52, 40], [51, 41]]])).toBe(false) })
  it('she may stop in the middle of every stroke and go on', () => {
    for (const id of IDS) for (const free of [false, true]) expect(write(new Tracer(id, free), lines(id).flatMap(s => s.length < 14 ? [s] : [s.slice(0, s.length >> 1), s.slice((s.length >> 1) - 1)])), id).toBe(true)
  })
})
describe('a letter that stands a little aside', () => {
  it.each(['', 'k'])('is not taken for another one (%s)', k => {
    const wrong: string[] = []
    for (const drawn of ALPHABET) for (const target of ALPHABET) if (drawn !== target) for (const dx of STEPS) for (const dy of STEPS) if (write(new Tracer(k + target), move(lines(k + drawn), (x, y) => [x + dx, y + dy]))) wrong.push(`${k}${target}<${drawn} ${dx},${dy}`)
    expect(wrong).toEqual([])
  }, 60000)
  it('is still accepted as itself, also tilted, smaller, larger or drawn with a slow wobble', () => {
    for (const id of IDS) for (const way of [strokesOf(id), ...ALSO[id] ?? []]) {
      const l = way.map(smooth)
      for (const dx of STEPS) for (const dy of STEPS) expect(write(new Tracer(id), move(l, (x, y) => [x + dx, y + dy])), `${id} ${dx},${dy}`).toBe(true)
      for (let n = 1; n <= 8; n++) { const r = seeded(n * 77), a = r() * 6, size = 0.95 + r() * 0.1, tilt = (r() - 0.5) * 0.1; expect(write(new Tracer(id), move(l, (x, y, i) => [50 + (x - 50) * size + tilt * (50 - y) + 2 * Math.sin(i / 6 + a), 50 + (y - 50) * size + 2 * Math.cos(i / 7 + a)])), `${id} wobble ${n}`).toBe(true) }
    }
  }, 60000)
})
