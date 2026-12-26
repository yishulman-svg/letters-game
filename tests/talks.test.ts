import { describe, expect, it } from 'vitest'
import { guess, guessWord } from '../src/activities/spell'
import { smooth, STROKES, strokesOf, type Pt } from '../src/activities/strokes'
import { LINES } from '../src/content/lines'
import { ASKS, CHOICES, choiceOf, meaning, MOODS, plainAnswer, TALK_LINES } from '../src/content/talks'
import { WHO_NAMES } from '../src/world/residents'
import { ABOUT, LETTER_TOPICS, lighten, loadAbout, memory, nextTopic, NUMBER_TOPICS, readAbout, saveAbout, type About } from '../src/learning/about'
import { strip } from '../src/learning/hebrew'
import { isProgressKey } from '../src/learning/store'

import { makeThing } from '../src/world/things'

const shelf = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), m } }
const full: About = { name: 'נועה', ink: [[[[1, 2], [3, 4]]], [], [[[5, 6]]], [[[7, 8]]]], color: 'red', fruit: 'תות', age: 7, apples: 3, letter: 'ש', asked: { name: 'd1' }, told: 'd1' }

describe('what she told', () => {
  it('is kept apart from her progress and comes back as it was', () => {
    const s = shelf(); expect(saveAbout(full, s)).toBe(true); expect(loadAbout(s)).toEqual(full); expect(isProgressKey(ABOUT)).toBe(false)
    saveAbout({}, s); expect(s.m.size).toBe(0)
  })
  it('ignores what is damaged or strange', () => {
    for (const x of [null, '', '{', '[]', '7', 'null']) expect(readAbout(x)).toEqual({})
    expect(readAbout(JSON.stringify({ name: '<img src=x>', color: '"><b>', age: 70, apples: 0, letter: 'ab', fruit: 5, asked: 3 }))).toEqual({})
    expect(readAbout(JSON.stringify({ name: 'נועה', ink: [[['x']]] }))).toEqual({ name: 'נועה' })
  })
  it('works without a store', () => { expect(loadAbout(null)).toEqual({}); expect(saveAbout(full, null)).toBe(false); expect(saveAbout(full, { ...shelf(), setItem() { throw new Error('full') } })).toBe(false) })
  it('keeps her lines light', () => { const l: Pt[] = Array.from({ length: 900 }, (_, i) => [i / 9.1, i / 9.3]), [k] = lighten([l]); expect(k.length).toBeLessThan(45); expect(k.at(-1)).toEqual([Math.round(899 / 9.1), Math.round(899 / 9.3)]) })
})
describe('what is asked', () => {
  it('begins with the name, and never asks twice', () => {
    const a: About = {}, seen: string[] = []
    for (let i = 0; i < 20; i++) { const t = nextTopic(a, 'letters', 'd1'); if (!t) break; seen.push(t); if (t === 'mood') (a.asked ??= {}).mood = 'd1'; else (a as Record<string, unknown>)[t] = 'x' }
    expect(seen).toEqual(LETTER_TOPICS); expect(nextTopic(a, 'letters', 'd2')).toBe('mood')
  })
  it('a question that was passed comes back only on another day', () => { const a: About = { asked: { name: 'd1' } }; expect(nextTopic(a, 'letters', 'd1')).toBe('color'); expect(nextTopic(a, 'letters', 'd2')).toBe('name') })
  it('people ask what they care about, after the name', () => { expect(nextTopic({}, 'letters', 'd', 'fruit')).toBe('name'); expect(nextTopic({ name: 'א' }, 'letters', 'd', 'fruit')).toBe('fruit'); expect(nextTopic({ name: 'א', fruit: 'tut' }, 'letters', 'd', 'fruit')).toBe('color'); expect(nextTopic({ name: 'א' }, 'numbers', 'd', 'fruit')).toBe('age') })
  it('the street asks about numbers', () => { expect(nextTopic({}, 'numbers', 'd')).toBe(NUMBER_TOPICS[0]) })
  it('the village remembers once a day, and only from another day', () => { expect(memory(full, 'd1')).toBeUndefined(); expect(memory({ ...full, told: 'd0' }, 'd1', () => 0)).toBe('color'); expect(memory({}, 'd2')).toBeUndefined(); expect(memory(full, 'd2', () => 0)).toBe('name') })
  it('every topic has its lines, and everyone who asks lives here', () => {
    const ids = LINES.map(l => l.id); for (const t of [...LETTER_TOPICS, ...NUMBER_TOPICS]) { expect(ids).toContain(`talk_${t}`); if (t !== 'mood') expect(ids).toContain(`talk_${t}_ty`) }
    for (const m of MOODS) { expect(ids).toContain(`talk_mood_${m.id}`); expect(ids).toContain(`talk_m_${m.id}`) }
    for (const t of LETTER_TOPICS.filter(t => t !== 'mood')) expect(ids).toContain(`know_${t}`)
    for (const n of Object.keys(ASKS)) expect(WHO_NAMES).toContain(n)
    for (const c of Object.values(CHOICES).flat()) { expect(ids).toContain(c.line); if (c.thing) expect(makeThing(c.thing).children.length).toBeGreaterThan(0) }
    expect(TALK_LINES.every(([, t]) => /[\u05b0-\u05bc]/.test(t))).toBe(true)
  })
})
describe('answers', () => {
  it('a ready answer is understood with and without vowel marks, any other word stays', () => { expect(meaning('fruit', 'תפוח')).toBe('tapuach'); for (const [t, l] of Object.entries(CHOICES)) for (const c of l) { expect(meaning(t as 'fruit', strip(c.text))).toBe(c.id); expect(plainAnswer(t as 'fruit', c.id)).toBe(c.plain) } expect(meaning('fruit', 'מנגו')).toBe('מנגו'); expect(choiceOf('fruit', 'מנגו')).toBeUndefined() })
})
describe('reading letters on an empty page', () => {
  const wobble = (id: string, n: number): Pt[][] => strokesOf(id).map(s => smooth(s).map(([x, y], i): Pt => [50 + (x - 50) * 0.92 + Math.sin(i * 0.35 + n) * 1.5 + (n % 5) - 2, 50 + (y - 50) * 0.92 + Math.cos(i * 0.31 + n * 2) * 1.5]))
  it('finds nearly every letter, and always offers the right one', () => {
    let right = 0, all = 0
    for (const id of Object.keys(STROKES)) for (const n of [1, 2, 3]) { const r = guess(wobble(id, n), 'ךםןףץ'.includes(id)); all++; if (r[0] === id) right++; expect(r, id).toContain(id) }
    expect(right / all).toBeGreaterThan(0.93)
  })
  it('final letters stand only at the end of a word', () => { const w = guessWord([strokesOf('ש'), strokesOf('ל'), strokesOf('ו'), strokesOf('ם')]); expect(w.map(x => x[0]).join('')).toBe('שלום'); expect(w[1].some(l => 'ךםןףץ'.includes(l))).toBe(false); expect(w[3].some(l => 'כמנפצ'.includes(l))).toBe(false) })
  it('a space ends a word too', () => { expect(guessWord([strokesOf('ר'), strokesOf('ם'), [], strokesOf('ב')]).map(x => x[0]).join('')).toBe('רם ב') })
  it('an empty page is nothing', () => { expect(guess([], false)).toEqual([]); expect(guess([[[5, 5]]], true)).toEqual([]) })
})
