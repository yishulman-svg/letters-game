import { describe, it, expect } from 'vitest'
import { LETTERS } from '../src/content/letters'
import { answer, newItem, isMastered, dueItems, dayKey } from '../src/learning/mastery'
import { pickChoices } from '../src/learning/choices'
import { loadProgress, saveProgress, emptyProgress } from '../src/learning/store'

const all = LETTERS.map(l => l.id)
const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647

describe('mastery', () => {
  it('needs correct answers on two separate days', () => {
    let i = newItem('aba')
    i = answer(i, true, '2026-12-25'); i = answer(i, true, '2026-12-25')
    expect(isMastered(i)).toBe(false)
    expect(isMastered(answer(i, true, '2026-12-26'))).toBe(true)
  })
  it('widens review gaps: 1, 2, 4, 8, 16 days', () => {
    let i = newItem('x'), day = '2026-12-25'; const gaps: number[] = []
    for (let n = 0; n < 6; n++) {
      i = answer(i, true, day)
      gaps.push((Date.parse(i.due) - Date.parse(day)) / 864e5); day = i.due
    }
    expect(gaps).toEqual([1, 2, 4, 8, 16, 16])
  })
  it('repeating on the same day does not widen the gap', () => {
    const a = answer(newItem('x'), true, '2026-12-25')
    expect(answer(a, true, '2026-12-25')).toEqual(a)
  })
  it('brings a missed item back today and returns it to training', () => {
    let i = answer(answer(newItem('x'), true, '2026-12-25'), true, '2026-12-26')
    i = answer(i, false, '2026-12-28')
    expect(i.due).toBe('2026-12-28'); expect(isMastered(i)).toBe(false)
  })
  it('lists due items, oldest first', () => {
    const a = { ...newItem('a'), due: '2026-12-24' }, b = { ...newItem('b'), due: '2026-12-20' }, c = { ...newItem('c'), due: '2027-01-01' }
    expect(dueItems([a, b, c], '2026-12-25').map(i => i.id)).toEqual(['b', 'a'])
  })
  it('uses the local calendar day', () => expect(dayKey(new Date(2026, 11, 5, 0, 30))).toBe('2026-12-05'))
})

describe('choices', () => {
  it('never puts sound-alikes together in a sound question', () => {
    for (const t of LETTERS) for (let s = 1; s < 40; s++) {
      const c = pickChoices({ target: t.id, known: all, count: 4, kind: 'sound', solid: all, rng: seeded(s) })
      expect(c).toContain(t.id); expect(new Set(c).size).toBe(c.length)
      for (const x of c) for (const y of c) if (x !== y)
        expect(LETTERS.find(l => l.id === x)!.soundsLike, `${x} ${y}`).not.toContain(y)
    }
  })
  it('avoids look-alikes until both letters are solid', () => {
    for (let s = 1; s < 60; s++)
      expect(pickChoices({ target: 'ה', known: all, count: 4, kind: 'shape', solid: ['ה'], rng: seeded(s) })).not.toContain('ח')
  })
  it('contrasts a look-alike once both are solid', () => {
    expect(pickChoices({ target: 'ה', known: all, count: 3, kind: 'shape', solid: ['ה', 'ח'], rng: seeded(3) })).toContain('ח')
  })
  it('always asks a real question, also when she knows only letters that sound or look like it', () => {
    for (const l of LETTERS) for (const known of [[l.id], [l.id, ...l.soundsLike, ...l.looksLike, 'ץ']]) for (const count of [2, 3]) for (let s = 1; s < 9; s++) {
      const c = pickChoices({ target: l.id, known, count, kind: 'sound', solid: [], rng: seeded(s) }); expect(c, l.id).toHaveLength(count); expect(c).toContain(l.id)
      for (const x of c) if (x !== l.id) { expect(l.soundsLike).not.toContain(x); expect(l.looksLike).not.toContain(x) }
    }
  })
})

describe('store', () => {
  const mem = (v: string | null) => ({ getItem: () => v, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 })
  it('starts fresh on missing, corrupt or wrong-shaped data', () => {
    for (const v of [null, '{bad', '[]', '7', '{"v":1,"items":3}']) expect(loadProgress(mem(v))).toEqual(emptyProgress())
  })
  it('survives blocked storage', () => {
    const blocked = { getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') }, removeItem: () => {}, key: () => null, length: 0 }
    expect(loadProgress(blocked)).toEqual(emptyProgress())
    expect(saveProgress(emptyProgress(), blocked)).toBe(false)
  })
  it('round-trips', () => {
    let v: string | null = null
    const s = { getItem: () => v, setItem: (_: string, x: string) => { v = x }, removeItem: () => {}, key: () => null, length: 0 }
    const p = { ...emptyProgress(), done: ['ב'], more: ['2ב'], items: { aba: answer(newItem('aba'), true, '2026-12-25') } }
    expect(saveProgress(p, s)).toBe(true); expect(loadProgress(s)).toEqual(p)
  })
})
