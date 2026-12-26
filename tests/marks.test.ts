import { describe, expect, it } from 'vitest'
import { markQuestions, placeOf, quietWord, rankSigns, signsFor } from '../src/activities/marks'
import { KEYS, textOf } from '../src/activities/plan'
import { LETTERS } from '../src/content/letters'
import { LINES } from '../src/content/lines'
import { MARKS, SIGNS, VOWEL_WORDS } from '../src/content/vowels'
import { WORDS } from '../src/content/words'
import { clusters } from '../src/learning/hebrew'
import { answer, isMastered, newItem, type Item } from '../src/learning/mastery'
import { itemName } from '../src/ui/parents'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const ALL = LETTERS.map(l => l.id), ids = new Set(LINES.map(l => l.id)), today = '2026-12-26'
const each = (f: (letter: string, rng: () => number) => void) => { for (const l of ALL) for (let n = 1; n <= 25; n++) f(l, seeded(n * 7919)) }

describe('level 3: every vowel mark', () => {
  it('knows all marks, each with its name in a line and a plain name for parents', () => {
    expect(SIGNS).toHaveLength(12); for (const m of MARKS) if (m.id !== 'chataf') expect(SIGNS.some(s => s.id === m.id), m.id).toBe(true)
    for (const s of SIGNS) { expect(ids.has(`with_${s.id}`)).toBe(true); expect(s.plain).toMatch(/^[א-ת ]+$/); expect(itemName(`m_${s.id}`)).toBe(s.plain); if (s.twin) expect(SIGNS.some(x => x.id === s.twin)).toBe(true) }
  })
  it('a question by sound never offers two marks that sound the same', () => each((l, rng) => {
    for (const q of markQuestions(l, {}, today, rng).filter(q => q.kind === 'sound')) { expect(new Set(q.options.map(o => o.sign.sound)).size).toBe(3); expect(q.target.line && ids.has(q.target.line)).toBeTruthy(); for (const o of q.options) expect(o.line, `${l} ${o.sign.id}`).not.toBeNull() }
  }))
  it('kamatz and patach, tsere and segol, shuruk and kubutz change over from one question to the next', () => each((l, rng) => {
    const [a, b] = markQuestions(l, {}, today, rng); for (const x of a.options) for (const y of b.options) expect(x.sign.id === y.sign.id && ['a', 'e', 'u'].includes(x.sign.sound) && l !== 'ו', `${l} ${x.sign.id}`).toBe(false)
  }))
  it('a question by name has one right answer, with its twin beside it', () => each((l, rng) => {
    const all = markQuestions(l, {}, today, rng); expect(all.map(q => q.kind)).toEqual(['sound', 'sound', 'name', 'name']); expect(new Set(all.map(q => q.target.sign.id)).size).toBe(4)
    for (const q of all) { expect(q.options).toHaveLength(3); expect(new Set(q.options.map(o => o.text)).size).toBe(3); expect(q.options.filter(o => o.text === q.target.text)).toHaveLength(1); expect(ids.has(`name_${KEYS[l]}`)).toBe(true) }
    for (const q of all.slice(2)) if (signsFor(l).some(s => s.id === q.target.sign.twin)) expect(q.options.some(o => o.sign.id === q.target.sign.twin)).toBe(true)
  }))
  it('chataf stands only under throat letters, and vav never carries another vav', () => {
    for (const l of ALL) { const s = signsFor(l).map(x => x.id); expect(s.some(x => x.startsWith('chataf'))).toBe('אהחע'.includes(l)); if (l === 'ו') expect(s).not.toContain('shuruk') }
  })
  it('finds the one place of a shva or a chataf in a word, and has several words for each', () => {
    const by = (id: string) => SIGNS.find(s => s.id === id)!, words = [...WORDS, ...VOWEL_WORDS]
    expect(placeOf('מַלְכָּה', by('shva'))).toBe(1); expect(placeOf('לָךְ', by('shva'))).toBe(-1); expect(placeOf('חֲמוֹר', by('shva'))).toBe(-1); expect(placeOf('אֱמֶת', by('chataf_segol'))).toBe(0)
    for (const [id, n] of [['shva', 5], ['chataf_patach', 5], ['chataf_segol', 2], ['chataf_kamatz', 2]] as const) expect(new Set(words.filter(w => placeOf(w.text, by(id)) >= 0).map(w => w.id)).size, id).toBeGreaterThanOrEqual(n)
    const seen = new Set<string>(); each((l, rng) => { const q = quietWord(l, { items: {}, today, rng }); expect(clusters(q.word.text)[q.at].normalize('NFD')).toContain(q.sign.sign); expect(ids.has(`word_${q.word.id}`)).toBe(true); seen.add(q.sign.id) }); expect(seen.size).toBe(4)
  })
  it('each mark is remembered on its own, and a missed one comes back first', () => {
    const items: Record<string, Item> = {}; for (const s of SIGNS) items[`m_${s.id}`] = answer(answer(newItem(`m_${s.id}`), true, '2026-12-25'), true, today)
    items.m_segol = answer(items.m_segol, false, today); expect(isMastered(items.m_tsere)).toBe(true); expect(isMastered(items.m_segol)).toBe(false)
    for (let n = 1; n < 30; n++) expect(rankSigns(SIGNS, items, today, seeded(n))[0].id).toBe('segol')
  })
  it('over a few lessons she meets every mark', () => {
    const items: Record<string, Item> = {}, rng = seeded(42); let day = 1
    for (const l of [...'בלמחשרדק']) { const at = `2026-12-${String(day++).padStart(2, '0')}`; for (const id of [...markQuestions(l, items, at, rng).map(q => q.target.sign.id), quietWord(l, { items, today: at, rng }).sign.id]) items[`m_${id}`] = answer(items[`m_${id}`] ?? newItem(`m_${id}`), true, at) }
    expect(Object.keys(items)).toHaveLength(12)
  })
  it('the question is written with the letter, not with the name of the letter', () => { expect(textOf('say_where')).toBe('אֵיפֹה הָאוֹת') })
})
