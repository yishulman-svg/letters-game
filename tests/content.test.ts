import { describe, it, expect } from 'vitest'
import { LETTERS, unlockedUnits } from '../src/content/letters'
import { WORDS, wordsFor } from '../src/content/words'
import { units, marks } from '../src/learning/hebrew'

const A_MARKS = new Set(['\u05B0', '\u05B7', '\u05B8', '\u05BC', '\u05C1'])

describe('letters', () => {
  it('covers 22 letters and 5 final forms once each', () => {
    const all = LETTERS.flatMap(l => [l.id, ...(l.final ? [l.final] : [])])
    expect(all).toHaveLength(27)
    expect(new Set(all).size).toBe(27)
  })
  it('starts in the class order', () => {
    expect(LETTERS.slice(0, 5).map(l => l.id)).toEqual(['ב', 'א', 'ל', 'ח', 'ה'])
  })
  it('has symmetric sound-alike and look-alike links', () => {
    const by = new Map(LETTERS.map(l => [l.id, l]))
    for (const l of LETTERS) {
      for (const s of l.soundsLike) expect(by.get(s)!.soundsLike, `${l.id}~${s}`).toContain(l.id)
      for (const s of l.looksLike) expect(by.get(s)!.looksLike, `${l.id}~${s}`).toContain(l.id)
    }
  })
})

describe('words', () => {
  it.each(WORDS.map(w => [w.text, w] as const))('%s uses only version-one vowels', (_t, w) => {
    for (const m of marks(w.text)) expect(A_MARKS.has(m)).toBe(true)
  })
  it.each(WORDS.map(w => [w.text, w] as const))('%s is readable once every letter is taught', (_t, w) => {
    expect(wordsFor([...LETTERS.map(l => l.id), 'ץ'])).toContain(w)
  })
  it('offers only readable words for the first five letters', () => {
    const five = ['ב', 'א', 'ל', 'ח', 'ה']
    const list = wordsFor(five)
    expect(list.length).toBeGreaterThanOrEqual(5)
    const ok = unlockedUnits(five)
    for (const w of list) for (const u of units(w.text)) expect(ok.has(u)).toBe(true)
    expect(list.map(w => w.id)).toContain('aba')
  })
  it('does not offer soft bet before it is taught', () => {
    expect(wordsFor(['ב', 'א', 'ל', 'ח', 'ה']).map(w => w.id)).not.toContain('chalav')
    expect(wordsFor(['ב', 'א', 'ל', 'ח', 'ה', 'בֿ']).map(w => w.id)).toContain('chalav')
  })
  it('has unique ids', () => expect(new Set(WORDS.map(w => w.id)).size).toBe(WORDS.length))
})
