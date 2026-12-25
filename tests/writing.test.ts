import { describe, expect, it } from 'vitest'
import { ALSO, smooth, STROKES, strokesOf, Tracer, type Pt } from '../src/activities/strokes'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const ALPHABET = [...'אבגדהוזחטיכךלמםנןסעפףצץקרשת'], STYLES = ['', 'k']
/** Draws strokes the way a finger does, and lifts it after each. */
const write = (t: Tracer, strokes: Pt[][]) => { for (const s of strokes) { for (const p of s) t.move(p); t.lift() } return t.done }
const lines = (id: string) => strokesOf(id).map(smooth)

/** Written by hand from school sheets, not read from the game: where each stroke starts (s) and ends (e), in thirds of the letter: x l/c/r, y t/m/b. */
const SHEETS: Record<string, string> = {
  // https://dapeytirgul.co.il/articles/hebrew-letters-print-and-cursive/ (print)
  ב: 'lt>rb lb>rb', ט: 'ct>lt', מ: 'lb>cb lt>lm', פ: 'lt>lb lt>cm', ף: 'lt>rb lt>cm', צ: 'lt>lb rt>cm', ץ: 'lt>cb rt>cm', ש: 'lt>rt ct>lb', א: 'lt>rb rt>cm cm>lb', ד: 'lt>rt rt>rb', ל: 'lt>cb', ם: 'lt>lt', ת: 'lt>rb lt>lb',
  // the same page, and Et Zeh pp. 31-35 (handwriting)
  kט: 'rm>rt', kל: 'cm>rt', kע: 'rt>lt', kף: 'cm>lm', kץ: 'cm>lt', kש: 'rm>lm', kג: 'ct>rb', kח: 'lt>cb lt>lb', kת: 'ct>rb ct>lb', kך: 'lt>lb', kא: 'ct>lb rt>cb', kמ: 'rt>lb', kק: 'lt>cm cm>lb', kה: 'lt>cb lm>lb',
}
describe('writing models', () => {
  it.each(Object.entries(SHEETS))('%s starts and ends where the school sheets do', (id, plan) => {
    const all = strokesOf(id), xs = all.flat().map(p => p[0]), ys = all.flat().map(p => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const near = (p: Pt, z: string) => { const x = (p[0] - x0) / (x1 - x0), y = (p[1] - y0) / (y1 - y0); expect(Math.abs(x - ({ l: 0.17, c: 0.5, r: 0.83 } as Record<string, number>)[z[0]]), `${id} ${z} x ${x}`).toBeLessThan(0.36); expect(Math.abs(y - ({ t: 0.17, m: 0.5, b: 0.83 } as Record<string, number>)[z[1]]), `${id} ${z} y ${y}`).toBeLessThan(0.36) }
    const want = plan.split(' '); expect(all).toHaveLength(want.length)
    want.forEach((w, i) => { const [s, e] = w.split('>'); near(all[i][0], s); near(all[i][all[i].length - 1], e) })
  })
})
describe('writing', () => {
  it.each(STYLES.flatMap(k => ALPHABET.map(l => k + l)))('%s: accepted along its strokes, also with a shaky or fast finger', id => {
    for (const guided of [false, true]) for (const every of [1, 5]) for (let seed = 1; seed <= 25; seed++) {
      const r = seeded(seed), t = new Tracer(id, !guided)
      expect(write(t, lines(id).map(s => s.filter((_, i) => i % every === 0 || i === s.length - 1).map(([x, y]) => [x + (r() - 0.5) * 8, y + (r() - 0.5) * 8] as Pt))), `${id} ${every} ${seed}`).toBe(true)
    }
  })
  it('no letter is accepted as another one', () => {
    const wrong: string[] = []
    for (const k of STYLES) for (const target of ALPHABET) for (const drawn of ALPHABET) if (target !== drawn) for (const way of [strokesOf(k + drawn), ...(k ? [] : ALSO[drawn] ?? [])]) if (write(new Tracer(k + target), way.map(smooth))) wrong.push(`${k}${target}<${drawn}`)
    expect(wrong).toEqual([])
  })
  it('backwards is not accepted, except where both ways are taught', () => {
    for (const k of STYLES) for (const l of ALPHABET) if (k + l !== 'ט') expect(write(new Tracer(k + l), lines(k + l).map(s => [...s].reverse())), k + l).toBe(false)
  })
  it('a missing start or end is not a whole letter', () => { for (const k of STYLES) for (const l of ALPHABET) expect(write(new Tracer(k + l), lines(k + l).map(s => s.slice(Math.min(10, s.length >> 1), -3))), k + l).toBe(false) })
  it.each(Object.entries(ALSO))('%s: other taught ways count when she writes alone, but not mixed', (id, ways) => {
for (const w of ways) { expect(write(new Tracer(id), w.map(smooth))).toBe(true); expect(write(new Tracer(id, false), w.map(smooth)), 'guided shows one way').toBe(false); if (w.length > 1 && w[0].join() !== strokesOf(id)[0].join() && w[1].join() !== strokesOf(id)[1].join() && !ways.some(o => o.join('|') === [w[0], ...strokesOf(id).slice(1)].join('|'))) expect(write(new Tracer(id), [smooth(w[0]), ...lines(id).slice(1)]), 'mixed').toBe(false) }
  })
  it('a touch or a scribble is not a letter', () => {
    expect(write(new Tracer('kי'), [[[50, 46], [50, 47]]])).toBe(false); expect(write(new Tracer('kי'), [[[55, 31], [54, 34]]])).toBe(false)
    const r = seeded(4); for (const k of STYLES) for (const l of ALPHABET) expect(write(new Tracer(k + l), Array.from({ length: 6 }, () => Array.from({ length: 40 }, () => [r() * 100, r() * 100] as Pt))), k + l).toBe(false)
  })
  it('goes on where she stopped, tries only the same stroke again, and forgets an interrupted touch', () => {
    const t = new Tracer('ל', false), s = lines('ל')[0]
    s.slice(0, 20).forEach(p => t.move(p)); expect(t.lift()).toBe('part'); const r = t.reached; expect(r).toBeGreaterThan(15)
    t.move([95, 95]); t.move([80, 95]); expect(t.lift()).toBe('miss'); expect(t.reached).toBe(r)
    s.slice(r, r + 9).forEach(p => t.move(p)); expect(t.lift(true)).toBeNull(); expect(t.reached).toBe(r)
    s.slice(r - 2).forEach(p => t.move(p)); expect(t.done).toBe(false); expect(t.lift()).toBe('done'); expect(t.done).toBe(true)
    const h = new Tracer('ה', false); lines('ה')[0].forEach(p => h.move(p)); expect(h.lift()).toBe('done'); lines('ח')[1].forEach(p => h.move(p)); expect(h.lift()).toBe('miss'); expect(h.stroke).toBe(1)
  })
  it('while a line is added the finished letter stays, and only lifting decides', () => {
    const t = new Tracer('ר', false); write(t, lines('ר')); t.move([29, 48]); t.move([29, 65]); expect(t.done).toBe(true); expect(t.stroke).toBe(t.strokes.length); expect(t.lift()).toBe('miss'); expect(t.done).toBe(false); expect(t.strokes[t.stroke]).toBeDefined()
  })
  it('the way that was finished is the one shown', () => { const t = new Tracer('פ'); write(t, [lines('פ')[0], ...ALSO.פ[0].map(smooth)]); expect(t.done).toBe(true); expect(t.stroke).toBe(t.strokes.length) })
  it('one line too many starts the letter again', () => { const t = new Tracer('ר'); expect(write(t, lines('ר'))).toBe(true); lines('ה')[1].forEach(p => t.move(p)); expect(t.lift()).toBe('miss'); expect(t.done).toBe(false); expect(write(t, lines('ר'))).toBe(true) })
  it('every print letter has a model', () => expect(Object.keys(STROKES).sort()).toEqual([...ALPHABET].sort()))
})
