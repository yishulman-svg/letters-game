import { describe, expect, it, vi } from 'vitest'
vi.stubGlobal('document', { querySelector: () => null, createElement: () => ({}), addEventListener() {} })
import { fileFor } from '../src/audio/voice'
import { ACTS, BOOKS, bookKey, questions, seenIn, sentence, titleOf, wordText } from '../src/content/books'
import { LINES } from '../src/content/lines'
import { STORY_LINES } from '../src/content/story-lines'
import { askOf, journeyKey, journeyOf, journeys, warmUp } from '../src/learning/journey'
import { emptyProgress, isProgressKey, Keeper, loadProgress } from '../src/learning/store'
import { newItem } from '../src/learning/mastery'
import { CHAPTERS, seen, waiting } from '../src/story/chapters'
import { PLACES } from '../src/world/map'
import { OPEN, stallKey } from '../src/numbers/content'

const LETTERS = PLACES.map(p => p.id), known = new Set(LINES.map(l => l.id))
const rng = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

describe('the story', () => {
  it('comes in order, each part once, and never two at a time', () => {
    const p = emptyProgress(), order: string[] = []
    for (let n = 0; n <= 23; n++) for (let id = waiting(p, 'letters', n); id; id = waiting(p, 'letters', n)) { order.push(`${n} ${id}`); p.more.push(id); expect(seen(p, id)).toBe(true) }
    expect(order).toEqual(['0 s_start', '3 s_lanterns', '7 s_sorry', '12 s_kites', '18 s_thanks', '23 s_party'])
  })
  it('someone who has played for long still gets it from the beginning', () => { const p = emptyProgress(); expect(waiting(p, 'letters', 23)).toBe('s_start'); p.more.push('s_start'); expect(waiting(p, 'letters', 23)).toBe('s_lanterns') })
  it('the market has a part of its own, and the letters never bring it', () => { const p = emptyProgress(); expect(waiting(p, 'numbers', 9)).toBeUndefined(); expect(waiting(p, 'numbers', 10)).toBe('s_market'); p.more.push(...CHAPTERS.filter(c => c.world === 'letters').map(c => c.id)); expect(waiting(p, 'letters', 23)).toBeUndefined() })
  it('every line has its vowel marks, and every line the code speaks exists', async () => {
    for (const [, rows] of STORY_LINES) for (const [id, text] of rows) for (const w of text.split(/[\s,.:!?׳]+/).filter(w => w.length > 1)) expect(w, id).toMatch(/[\u05B0-\u05BC]/)
    const code = Object.values(import.meta.glob(['../src/story/*.ts', '../src/activities/books.ts', '../src/activities/warmup.ts', '../src/main.ts'], { query: '?raw', import: 'default', eager: true })) as string[]
    const used = code.flatMap(c => [...c.matchAll(/'((?:wind|trip|book)_[a-z0-9]+)'/g)].map(m => m[1])); expect(used.length).toBeGreaterThan(20)
    for (const id of used) expect(known.has(id), id).toBe(true)
    for (const [, rows] of STORY_LINES) for (const [id] of rows) if (/^(wind|trip|book)_/.test(id)) expect(used, id).toContain(id)
  })
})

describe('the books', () => {
  it('every word is a known word with a recording of its own', () => { for (const b of BOOKS) for (const w of [...b.title, ...b.pages.flatMap(p => p.words)]) { expect(known.has(`word_${w}`), w).toBe(true); expect(fileFor(`word_${w}`), w).toBeTruthy(); expect(wordText(w)).not.toBe(w) } })
  it('every sentence shows something, except the greeting', () => { for (const b of BOOKS) for (const p of b.pages) { if (sentence(p) !== wordText('shabat')) expect(seenIn(p).length, sentence(p)).toBeGreaterThan(0); if (p.key) expect(seenIn(p)).toContain(p.key) } expect(new Set(BOOKS.map(titleOf)).size).toBe(BOOKS.length) })
  it('a woman comes and a man comes: the words agree', () => { const she = ['chana', 'buba', 'oniya']; for (const b of BOOKS) for (const p of b.pages) { if (p.words.includes('baa')) expect(she).toContain(p.words[0]); if (p.words.some(w => ['ba', 'ratz', 'kafatz', 'kana', 'zaz', 'ala', 'lavan', 'katan', 'rach', 'kar', 'cham'].includes(w))) expect(she).not.toContain(p.words[0]) } expect(ACTS).toContain('baa') })
  it('a wrong sentence is never true of the picture', () => {
    for (const b of BOOKS) for (let s = 1; s < 60; s++) { const qs = questions(b, rng(s * 97)); expect(qs).toHaveLength(2); expect(qs[0].page).not.toBe(qs[1].page)
      for (const { page, options } of qs) { expect(options).toHaveLength(3); expect(options).toContain(page); expect(new Set(options.map(sentence)).size).toBe(3); for (const o of options) if (o !== page) { expect(seenIn(page), `${sentence(page)} / ${sentence(o)}`).not.toContain(o.key); expect(o.key).not.toBe(page.key) } } }
  })
})

describe('the journey of the day', () => {
  const day = '2026-12-25', item = (id: string, due: string, days = 1) => ({ ...newItem(id), due, days, last: '2026-12-20' })
  const items = Object.fromEntries([item('word_dag', '2026-12-24'), item('word_yam', '2026-12-21'), item('n_3+4', '2026-12-22'), item('game_ב', '2026-12-25'), item('word_gan', '2026-12-30'), item('ב', '2026-12-20'), item('n_5', '2026-12-20'), item('script_dag', '2026-12-20'), item('m_kamatz', '2026-12-20')].map(i => [i.id, i]))
  it('remembers what is due, the oldest first, in turns', () => { expect(warmUp(items, day).map(a => a.item)).toEqual(['word_yam', 'n_3+4', 'game_ב', 'word_dag']); expect(askOf(newItem('ב'))).toBeNull(); expect(askOf(newItem('n_5?3'))).toBeNull(); expect(warmUp({}, day)).toEqual([]) })
  it('has something old, something new and a book', () => {
    const p = { ...emptyProgress(), done: ['ב'], more: ['1ב'], items }
    expect(journeyOf(p, day, 'א', LETTERS)).toEqual([{ kind: 'warm' }, { kind: 'place', id: 'א' }, { kind: 'book', id: BOOKS[0].id }])
    p.more.push(journeyKey(p, day), bookKey(BOOKS[0].id)); expect(journeys(p)).toBe(1); p.more.push(journeyKey(p, day)); expect(journeys(p)).toBe(2); expect(new Set(p.more).size).toBe(p.more.length)
    expect(journeyOf(p, day, 'א', LETTERS)[1]).toEqual({ kind: 'stall', id: 'apples' }); expect(journeyOf(p, day, 'א', LETTERS)[2]).toEqual({ kind: 'book', id: BOOKS[1].id })
  })
  it('always has three stops that exist, also when everything is done', () => {
    const p = { ...emptyProgress(), done: [...LETTERS], more: [...LETTERS.flatMap(l => [1, 2, 3, 4].map(n => `${n}${l}`)), ...OPEN.flatMap(s => [1, 2, 3].map(n => stallKey(n, s))), ...BOOKS.map(b => bookKey(b.id))] }
    for (let n = 0; n < 12; n++) { const s = journeyOf(p, day, undefined, LETTERS); expect(s).toHaveLength(3); expect(s[2].kind).toBe('book'); expect(s[0]).not.toEqual(s[1]); p.more.push(journeyKey(p, day)) }
  })
  it('is kept on the device like everything else', () => {
    const m = new Map<string, string>(), store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v) }, removeItem: (k: string) => { m.delete(k) }, key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size } }
    const p = emptyProgress(), k = new Keeper(p, store); p.more.push(journeyKey(p, day), 's_start', 'b_yam'); expect(k.save()).toBe('ok'); expect([...m.keys()].every(isProgressKey)).toBe(true); expect(loadProgress(store).more.sort()).toEqual([...p.more].sort())
  })
})

describe('for the grown-ups', () => {
  it('always has two or three things to do at home, about what she practises now', async () => {
    const { atHome, itemName } = await import('../src/ui/parents'), p = emptyProgress(); expect(atHome(p)).toHaveLength(2)
    for (const id of ['word_dag', 'ב', 'n_3+4', 'n_5?3', 'book_yam']) p.items[id] = { ...newItem(id), due: '2026-12-25' }
    const all = atHome(p); expect(all).toHaveLength(3); expect(all.join()).toContain('3 + 4'); expect(all.join()).toContain('האות ב'); expect(itemName('book_yam')).toContain(wordText('yam'))
  })
})

describe('light and lanterns', () => {
  it('gives every letter a lantern of its own, high enough to walk under', async () => {
    const { lanternSpots } = await import('../src/world/lanterns'), spots = lanternSpots(LETTERS.length)
    expect(spots).toHaveLength(LETTERS.length)
    for (const [i, a] of spots.entries()) { expect(a[1]).toBeGreaterThan(2.4); for (const b of spots.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeGreaterThan(0.3) }
  })
  it('ends the day in the evening, and stays there', async () => {
    const { Daylight, TIMES } = await import('../src/world/daylight'), later = Daylight.prototype.later, day = { goal: 0 }
    for (let i = 0; i < 9; i++) later.call(day as never)
    expect(day.goal).toBe(TIMES.length - 1)
  })
  it('drops what is only beautiful first on a slow device', async () => {
    const { Quality } = await import('../src/world/quality'), q = new Quality(false, () => {}); expect(q.now.glow).toBe(true); expect(q.now.life).toBe(1); const plants = q.now.plants
    q.level = 1; expect(q.now.glow).toBe(false); expect(q.now.plants).toBe(plants); q.level = 5; expect(q.now.life).toBeLessThan(0.2)
    expect(new Quality(true, () => {}).now.glow).toBe(false)
  })
})

describe('the garden in her corner', () => {
  it('has one flower for every journey, off the paths of her rug and of each other', async () => {
    const { makeCorner } = await import('../src/world/corner'), corner = makeCorner(); expect(corner.garden(0, true)).toBeNull()
    const spots = Array.from({ length: 30 }, (_, i) => corner.garden(i + 1, true)!); expect(corner.garden(45, true)).toEqual(spots.at(-1))
    for (const [i, a] of spots.entries()) for (const b of spots.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(0.3)
  })
})
