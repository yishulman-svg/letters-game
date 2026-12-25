import { describe, expect, it } from 'vitest'
import { DIGITS, DIGITS_ALSO, readDigit } from '../src/activities/digits'
import { looksLikeAnother, smooth, STROKES, strokesOf, Tracer, type Pt } from '../src/activities/strokes'
import { SCRIPT } from '../src/activities/script'
import { answer, newItem } from '../src/learning/mastery'
import { emptyProgress, Keeper, KEY, loadProgress } from '../src/learning/store'
import { captions, type Spoken } from '../src/audio/voice'
import { LETTERS } from '../src/content/letters'
import { WORDS } from '../src/content/words'
import { strip } from '../src/learning/hebrew'
import { FINALS, heard, scriptTiles, wordsToBuild } from '../src/activities/plan'
import { alike, answerOf, belongs, itemOf, pool, question, taskOf, tasks } from '../src/numbers/plan'
import { envelopeTasks } from '../src/numbers/rounds'
import { itemName } from '../src/ui/parents'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const paths = (id: string) => strokesOf(id).map(smooth)
const draw = (t: Tracer, s: Pt[]) => { for (const p of s) t.move(p); return t.lift() }
const size = (ss: Pt[][], k: number): Pt[][] => ss.map(s => s.map(([x, y]) => [50 + k * (x - 50), 50 + k * (y - 50)]))
const wrote = (id: string, ss: Pt[][], free = true) => { const t = new Tracer(id, free); ss.forEach(s => draw(t, s)); return t.done }

describe('writing: a rest in the middle loses nothing', () => {
  const ids = [...Object.keys(STROKES), ...Object.keys(SCRIPT).map(k => 'k' + k), ...Object.keys(DIGITS).map(d => 'd' + d)]
  it.each([true, false])('lifting the finger at any point and going on from there (free: %s)', free => {
    const lost: string[] = []
    for (const id of ids) { const ss = paths(id); ss.forEach((s, j) => { for (let i = 1; i < s.length - 1; i++) { const t = new Tracer(id, free); ss.slice(0, j).forEach(x => draw(t, x)); draw(t, s.slice(0, i + 1)); draw(t, s.slice(i)); ss.slice(j + 1).forEach(x => draw(t, x)); if (!t.done) lost.push(`${id} ${j} ${i}`) } }) }
    expect(lost).toEqual([])
  })
  it('a wrong line that has faded no longer counts, but one that is still there does', () => {
    const t = new Tracer('י', true); draw(t, paths('ו')[0]); t.forget(); draw(t, paths('י')[0]); expect(t.done).toBe(true)
    const h = new Tracer('ר', true); draw(h, paths('ה')[1]); draw(h, paths('ר')[0]); expect(h.done).toBe(false)
  })
  it('letters that differ in one thing stay apart, also when they are a little smaller or larger', () => {
    for (const [want, is, k] of [['ס', 'ם', 0.9], ['ם', 'ס', 1.1], ['ר', 'ך', 0.9], ['ו', 'ן', 0.9]] as const) { expect(wrote(want, size(paths(is), k)), want).toBe(false); expect(wrote(is, size(paths(is), k)), is).toBe(true) }
    for (const id of 'סםרו') for (const k of [0.9, 1.1]) expect(wrote(id, size(paths(id), k)), id).toBe(true)
  })
  it('ש with an upright middle line, and 0 and 8 that begin on the left', () => {
    expect(wrote('ש', [paths('ש')[0], smooth([[51, 20], [51, 80]])])).toBe(true)
    for (const d of [0, 8]) for (const way of DIGITS_ALSO[d]) expect(wrote(`d${d}`, way.map(smooth)), String(d)).toBe(true)
  })
  it('a letter is not taken for another only because of its size', () => { for (const id of Object.keys(STROKES)) expect(looksLikeAnother(id, paths(id).flat())).toBe(false) })
})
describe('reading her digits', () => {
  it('what is no digit is not read as one', () => {
    const three = smooth(DIGITS[3][0])
    expect(readDigit([[[25, 50], [75, 50]], [[50, 14], [50, 86]]])?.sure).toBe(false)
    expect(readDigit([[[69, 22], [54, 14], [37, 22], [28, 42], [28, 66], [40, 83], [61, 85], [70, 76]]])?.sure).toBe(false)
    expect(readDigit([three.map(([x, y]): Pt => [100 - x, y])])?.sure).toBe(false)
  })
  it('every taught way is read', () => { for (const d of Object.keys(DIGITS)) for (const way of [DIGITS[d], ...DIGITS_ALSO[d] ?? []]) expect(readDigit(way.map(smooth))).toEqual({ digit: Number(d), sure: true }) })
})
describe('numbers', () => {
  it('more, less and the sign are three questions with their own answer and name', () => {
    const t = { kind: 'compare', a: 24, b: 35 } as const
    expect([answerOf(t), answerOf({ ...t, ask: 'less' }), answerOf({ ...t, ask: 'sign' })]).toEqual([35, 24, -1])
    expect(new Set([itemOf(t), itemOf({ ...t, ask: 'less' }), itemOf({ ...t, ask: 'sign' })]).size).toBe(3)
    for (const x of [t, { ...t, ask: 'less' as const }, { ...t, ask: 'sign' as const }, { kind: 'compare' as const, a: 24, b: 24, ask: 'sign' as const }]) expect(taskOf(itemOf(x))).toEqual(x)
    expect(question({ ...t, ask: 'less' })).toEqual(['say_n_less']); expect(itemName('n_24?35L')).toContain('פחות'); expect(itemName('n_24?24')).toContain('הסימן')
  })
  it('two equal sides come back when they were missed, but only where signs are asked', () => {
    const p = { items: { 'n_24?24': newItem('n_24?24') } }
    expect(itemOf(tasks('scales', 3, 4, p, '2026-01-01', seeded(3))[0])).toBe('n_24?24'); expect(tasks('scales', 2, 4, p, '2026-01-01', seeded(3)).map(itemOf)).not.toContain('n_24?24')
  })
  it('signs are asked only in the last level', () => { for (let s = 1; s < 25; s++) for (const l of [1, 2, 3]) for (const t of tasks('scales', l, 4, { items: {} }, '2026-01-01', seeded(s))) if (t.kind === 'compare') expect(t.ask === 'sign').toBe(l === 3) })
  it('the envelopes bring only what belongs to her level', () => {
    const items = Object.fromEntries(['n_47+8', 'n_60-20', 'n_2+3'].map(id => [id, newItem(id)]))
    for (let s = 1; s < 20; s++) { const one = envelopeTasks(items, 1, '2026-01-01', seeded(s)); expect(one.map(itemOf)).toContain('n_2+3'); for (const t of one) expect(answerOf(t)).toBeLessThanOrEqual(10); expect(envelopeTasks(items, 3, '2026-01-01', seeded(s)).map(itemOf)).toContain('n_47+8') }
  })
  it('after a look at the objects there is another one of the same kind to try', () => {
    for (const s of ['baskets', 'doves', 'train', 'scales']) for (const l of [2, 3]) for (const t of pool(s, l).filter((_, i) => i % 41 === 0)) { const x = alike(t, s, l, [itemOf(t)], seeded(5))!; expect(x.kind).toBe(t.kind); expect(itemOf(x)).not.toBe(itemOf(t)); expect(belongs(x, s, l)).toBe(true) }
  })
})
describe('captions', () => {
  const plain = (xs: (string | Spoken)[]) => captions(xs.map(x => typeof x === 'string' ? { id: x } : x)).map(c => ({ text: strip(c.text), cover: c.cover && strip(c.cover) }))
  it('a number of two parts is written as a whole, together with its question', () => {
    for (const lines of [['say_n_number', { id: 'num_20', secret: true }, { id: 'and_4', secret: true }], ['say_n_number', 'num_20', 'and_4']]) expect(plain(lines).at(-1)!.text).toBe('כתבי את המספר עשרים וארבע')
  })
  it('a sentence is never written twice', () => { for (const t of [{ kind: 'add', a: 24, b: 5 }, { kind: 'order', a: 34, b: 1 }] as const) for (const c of plain(question(t))) expect(c.text.split('כמה זה').length).toBeLessThan(3); expect(new Set(plain(question({ kind: 'add', a: 24, b: 5 })).map(c => c.text)).size).toBe(1) })
  it('while an answer is asked for it is not written, and neither is the one before', () => { for (const c of plain([{ id: 'word_aba', secret: true }])) { expect(c.cover).toBeTruthy(); expect(c.cover).not.toContain('אבא') } expect(plain(['say_looking', { id: 'syl_bet', secret: true }])[1].cover).not.toContain('ב\u05BC') })
})
describe('words in a lesson', () => {
  it('always with the letter of the lesson, and first one with its taught sound', () => {
    const today = '2026-01-01', all = LETTERS.map(l => l.id)
    for (const target of all) for (const level of [1, 2, 3]) for (let s = 1; s < 12; s++) {
      const recent = WORDS.slice(s, s + 12).map(w => w.id), ws = wordsToBuild(all, target, { items: {}, today, recent, rng: seeded(s) }, level), final = FINALS[target]?.shape ?? (target === 'צ' ? 'ץ' : target)
      const enough = WORDS.filter(w => strip(w.text).includes(target) || strip(w.text).includes(final)).length >= ws.length
      if (enough) for (const w of ws) expect(strip(w.text).includes(target) || strip(w.text).includes(final), `${target} ${level} ${w.text}`).toBe(true)
      if (WORDS.some(w => heard(w.text, target))) expect(heard(ws[0].text, target), `${target} ${level} ${ws[0].text}`).toBe(true)
    }
  })
  it('a word of one letter only has something to choose from', () => { for (const w of ['זז', 'וו']) for (let s = 1; s < 9; s++) { const t = scriptTiles([...w], seeded(s)); expect(t).toHaveLength(3); expect(new Set(t).size).toBe(2) } expect(scriptTiles([...'דג'], seeded(2)).sort()).toEqual([...'גד']) })
})
describe('two tabs', () => {
  class Shelf { m = new Map<string, string>(); get length() { return this.m.size } key(i: number) { return [...this.m.keys()][i] ?? null } getItem(k: string) { return this.m.get(k) ?? null } setItem(k: string, v: string) { this.m.set(k, v) } removeItem(k: string) { this.m.delete(k) } }
  it('a mistake is not lost when the other tab writes the same item in the same instant', () => {
    const s = new Shelf(), p = emptyProgress(); p.items['ב'] = { id: 'ב', days: 1, last: '2026-01-01', due: '2026-01-02' }; new Keeper(p, s).save(); s.setItem(KEY, JSON.stringify(p))
    const a = loadProgress(s), b = loadProgress(s), one = new Keeper(a, s), two = new Keeper(b, s)
    a.items['ב'] = { ...answer(a.items['ב'], false, '2026-01-03'), miss: 5 }; b.items['ב'] = answer(b.items['ב'], true, '2026-01-03')
    one.save(); s.setItem('letters-game:0:i:ב', JSON.stringify(b.items['ב'])) // the second tab had not seen the mistake yet
    expect(loadProgress(s).items['ב'].days).toBe(0); expect(two.sync()).toBe(true); expect(b.items['ב'].days).toBe(0)
    b.items['ב'] = answer(b.items['ב'], true, '2026-01-04'); two.save(); expect(loadProgress(s).items['ב'].days).toBe(1); one.sync(); expect(a.items['ב'].days).toBe(1)
  })
})
