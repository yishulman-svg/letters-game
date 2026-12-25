import { describe, expect, it, vi } from 'vitest'
import { asked, fileFor, Voice, type Line } from '../src/audio/voice'
import { bridgeRounds, envelopeRound } from '../src/activities/games'
import { vowelRounds } from '../src/activities/extra'
import { newUnits, pieceSound, rankWords, wordsToBuild } from '../src/activities/plan'
import { MARKS, wear, soundOfWear } from '../src/content/vowels'
import { WORDS } from '../src/content/words'
import { ORDER } from '../src/content/order'
import { LETTERS } from '../src/content/letters'
import { units } from '../src/learning/hebrew'
import { answer, isMastered, newItem, type Item } from '../src/learning/mastery'
import { levelKey, starsOf } from '../src/learning/levels'
import { emptyProgress, Keeper, KEY, loadProgress, readProgress } from '../src/learning/store'
import { leadTo, PLACES } from '../src/world/map'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const shelf = (text: string | null = null) => { let v = text; return { getItem: () => v, setItem: (_: string, x: string) => { v = x }, get value() { return v } } }

describe('captions', () => {
  /** What stands on the screen while lines are spoken. */
  async function captions(lines: Line[], volume = 1) {
    class Player { src = ''; volume = 1; muted = false; duration = 0.05; currentTime = 0; onended: (() => void) | null = null; onerror = null; pause() {} play() { setTimeout(() => this.onended?.(), 5); return Promise.resolve() } }
    vi.stubGlobal('Audio', Player); vi.stubGlobal('document', { hidden: false, addEventListener() {} })
    const seen: string[] = [], v = new Voice(t => seen.push(t)); v.settings({ volume, spare: false }); await v.say(lines); vi.unstubAllGlobals(); return seen
  }
  it('keeps the spelling she sees, for every vowel mark', async () => {
    for (const m of MARKS) for (const r of vowelRounds(m, [], seeded(3))) { expect(await captions([{ id: r.line, text: r.target }])).toEqual([r.target.normalize('NFC')]); expect(fileFor(r.line)).not.toBeNull() }
    for (const [l, sign, sound] of [['ל', '\u05B7', 'a'], ['ל', '\u05B6', 'e'], ['כ', '\u05B4', 'i'], ['מ', '\u05BB', 'u'], ['ו', '\u05B4', 'i']] as const) expect(await captions([{ id: soundOfWear(l, sound), text: wear(l, sign) }])).toEqual([wear(l, sign)])
  })
  it('does not show the answer to a listening question, unless there is no sound', async () => {
    const answer = 'word_dag'
    const heard = await captions(['game_envelopes', asked(answer)]); expect(heard.join(' ')).not.toContain('דָּג'); expect(heard.length).toBe(1)
    expect((await captions(['game_envelopes', asked(answer)], 0)).at(-1)).toBe('דָּג'.normalize('NFC'))
    const q = await captions(['say_find_letter', asked('name_dalet')]); expect(q.at(-1)).toBe('מִצְאִי אֶת הָאוֹת'.normalize('NFC'))
  }, 20000)
})
describe('choosing what to practise', () => {
  it('envelopes bring new words day after day, and still repeat', () => {
    const items: Record<string, Item> = {}, seen = new Set<string>(); let repeated = 0
    for (let d = 0; d < 22; d++) {
      const day = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10), round = envelopeRound(items, day, seeded(d + 1)); expect(new Set(round).size).toBe(5)
      if (d === 2) expect(round.some(w => !seen.has(w.id))).toBe(true)
      for (const w of round) { if (seen.has(w.id)) repeated++; seen.add(w.id); items[`word_${w.id}`] = answer(items[`word_${w.id}`] ?? newItem(`word_${w.id}`), true, day) }
    }
    expect(seen.size).toBeGreaterThan(40); expect(repeated).toBeGreaterThan(20); expect(Object.values(items).filter(isMastered).length).toBeGreaterThan(15)
  })
  it('envelopes: a missed word returns at once, and leaves room for new ones', () => {
    const today = '2026-12-25', items = Object.fromEntries(WORDS.slice(0, 9).map(w => [`word_${w.id}`, answer(newItem(`word_${w.id}`), false, today)])), r = envelopeRound(items, today)
    expect(r.filter(w => items[`word_${w.id}`])).toHaveLength(3)
  })
  it('the bridge uses every look-alike pair she knows', () => { for (let s = 1; s < 40; s++) expect(new Set(bridgeRounds(['ב', 'כ', 'ד', 'ר'], seeded(s)).filter(r => r.alike).map(r => [...r.pair].sort().join(''))).size).toBe(2) })
  it('a mistake in handwriting brings the word back in handwriting only', () => {
    const today = '2026-12-25', w = WORDS[12], rest = Object.fromEntries(WORDS.flatMap(x => ['script_', 'word_'].map(k => [k + x.id, answer(newItem(k + x.id), true, today)]))), items = { ...rest, [`script_${w.id}`]: answer(newItem(`script_${w.id}`), false, today) }
    expect(rankWords(WORDS, () => 0, { items, today, kind: 'script_', rng: () => 0 })[0].id).toBe(w.id); expect(rankWords(WORDS, () => 0, { items, today, rng: () => 0 })[0].id).toBe(WORDS[0].id)
  })
  it('a letter not met yet is always shown before the word, and only once', () => {
    expect(newUnits('בָּא', ['ב'])).toEqual(['א']); expect(newUnits('בָּא', ['ב'], ['uא'])).toEqual([]); expect(newUnits('צָב', ['ב', 'צ', 'י'])).toEqual(['ב\u05BF']); expect(newUnits('בָּא', ['ב', 'א'])).toEqual([])
    for (const level of [1, 2]) ORDER.forEach((id, i) => { for (const w of wordsToBuild(ORDER.slice(0, i), id, { items: {}, today: '2026-12-25', rng: seeded(7) }, level)) for (const u of newUnits(w.text, ORDER.slice(0, i + 1))) expect(units(w.text)).toContain(u) })
  })
  it('a lesson about hard ב, כ or פ starts with words that have it', () => { for (const l of ['ב', 'כ', 'פ']) for (let s = 1; s < 30; s++) { const [w] = wordsToBuild(l === 'ב' ? [] : ['ב', 'א', 'ל', 'ה', 'ר', 'מ', 'ד'], l, { items: {}, today: '2026-12-25', rng: seeded(s) }, 1); expect(units(w.text).includes(l) || /[ךף]/.test(w.text), w.text).toBe(true) } })
  it('Gabi leads through every level', () => {
    const all = PLACES.map(p => p.id); expect(leadTo([], () => false)?.id).toBe(all[0]); expect(leadTo(all, () => false)?.id).toBe(all[0]); expect(leadTo(all, id => id === all[0])?.id).toBe(all[1]); expect(leadTo(all, () => true)).toBeUndefined()
  })
  it('knows a sound for every letter that is introduced', () => { for (const l of LETTERS) expect(pieceSound(wear(l.id, '\u05B8')), l.id).not.toBeNull() })
})
describe('saved progress', () => {
  it('an old star stays when another level is finished later', () => {
    const s = shelf(JSON.stringify({ v: 1, done: ['ב'], items: {} })), p = loadProgress(s); expect(starsOf(p, 'ב')).toEqual([2])
    p.more.push(levelKey(1, 'ב')); new Keeper(p, s).save(); expect(starsOf(loadProgress(s), 'ב')).toEqual([1, 2])
    const fresh = shelf(JSON.stringify({ v: 1, done: ['ב'], items: {}, more: ['1ב'], level: 1 })); expect(starsOf(loadProgress(fresh), 'ב')).toEqual([1])
  })
  it('two open tabs both keep what was learned', () => {
    const s = shelf(), a = new Keeper(loadProgress(s), s), b = new Keeper(loadProgress(s), s)
    a.mine.done.push('ב'); a.mine.more.push('1ב'); a.mine.items.ב = answer(newItem('ב'), true, '2026-12-25'); expect(a.save()).toBe('ok')
    b.mine.done.push('א'); b.mine.more.push('1א'); b.mine.items.א = answer(newItem('א'), false, '2026-12-25'); expect(b.save()).toBe('ok')
    const p = readProgress(s.value)!; expect(p.done.sort()).toEqual(['א', 'ב']); expect(p.items.ב.days).toBe(1); expect(p.items.א.days).toBe(0); expect(p.more.sort()).toEqual(['1א', '1ב'])
  })
  it('starting over in one tab cannot be undone by another', () => {
    const s = shelf(JSON.stringify({ ...emptyProgress(), done: ['ב'], more: ['1ב'] })), other = new Keeper(loadProgress(s), s)
    s.setItem(KEY, JSON.stringify(emptyProgress(123))); other.mine.level = 3; expect(other.save()).toBe('old'); expect(readProgress(s.value)!.done).toEqual([])
  })
  it('says when nothing could be stored', () => { const full = { getItem: () => null, setItem: () => { throw new Error('full') } }; expect(new Keeper(emptyProgress(), full).save()).toBe('failed') })
})
