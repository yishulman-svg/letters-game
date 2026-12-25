import { describe, expect, it } from 'vitest'
import { bingoBoard, bridgeRounds, candleRounds, envelopeRound, nameOf, soundKey, wonLine, wordChoices } from '../src/activities/games'
import { FINALS, vowelQuestion, wordsToBuild, wordTiles } from '../src/activities/plan'
import { LETTERS } from '../src/content/letters'
import { LINES } from '../src/content/lines'
import { VOWEL_WORDS } from '../src/content/vowels'
import { WORDS } from '../src/content/words'
import { clusters, strip } from '../src/learning/hebrew'
import { GIFTS, giftsFor, levelKey, LEVELS, starsOf, suggested } from '../src/learning/levels'
import { emptyProgress, loadProgress } from '../src/learning/store'
import { canMake } from '../src/world/things'
import { chanukahLights } from '../src/world/corner'
import { itemName, summary } from '../src/ui/parents'

const ids = new Set(LINES.map(l => l.id)), ALL = LETTERS.map(l => l.id), by = (id: string) => LETTERS.find(l => l.id === id)!
const alikeSound = (a: string, b: string) => by(a).soundsLike.includes(b) || by(b).soundsLike.includes(a), alikeShape = (a: string, b: string) => by(a).looksLike.includes(b) || by(b).looksLike.includes(a)
const pick = { items: {}, today: '2026-12-25' }, words = [...WORDS, ...VOWEL_WORDS]
const many = (f: () => void) => { for (let i = 0; i < 60; i++) f() }

describe('levels', () => {
  it('words get longer and more of them, with the letter always inside', () => {
    for (const l of [...ALL, 'ץ']) {
      const len = (level: number) => { const ws = wordsToBuild([], l, pick, level); expect(ws).toHaveLength(LEVELS[level - 1].words); for (const w of ws) expect(strip(w.text).includes(l) || strip(w.text).includes(FINALS[l]?.shape ?? (l === 'צ' && level === 3 ? 'ץ' : l)), `${l} ${w.text}`).toBe(true); return ws.reduce((a, w) => a + clusters(w.text).length, 0) / ws.length }
      const [one, three] = [len(1), len(3)]; expect(three, l).toBeGreaterThanOrEqual(one)
    }
  })
  it('level 1 words are short and level 3 brings other vowels', () => {
    const one = ALL.flatMap(l => wordsToBuild([], l, pick, 1)); expect(one.filter(w => clusters(w.text).length <= 2).length).toBeGreaterThan(ALL.length * 0.7)
    const three = ALL.flatMap(l => wordsToBuild([], l, pick, 3)); expect(three.filter(w => !WORDS.some(x => x.id === w.id)).length).toBeGreaterThan(15)
  })
  it('vowel questions have three different sounds and a recorded line each', () => many(() => { for (const l of ALL) { const q = vowelQuestion(l); expect(new Set(q.options.map(o => o.line)).size).toBe(3); expect(q.options.some(o => o.text === q.target && o.line === q.line)).toBe(true); for (const o of q.options) expect(ids.has(o.line), o.line).toBe(true) } }))
  it('harder levels add one more extra piece', () => { expect(wordTiles('דָּג', ALL, Math.random, 2).length).toBe(4); expect(wordTiles('דָּג', ALL, Math.random, 0).length).toBe(2) })
  it('keeps finished levels, and old saves count as level 2', () => {
    const p = emptyProgress(); expect(p.level).toBe(1); p.done.push('ב'); p.more.push(levelKey(1, 'ב'), levelKey(3, 'ב')); expect(starsOf(p, 'ב')).toEqual([1, 3]); expect(starsOf(p, 'א')).toEqual([])
    const load = (o: object) => loadProgress({ getItem: () => JSON.stringify(o), setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 }); expect(load({ v: 1, done: ['ב'], items: {} }).level).toBe(2); expect(load({ v: 1, done: [], items: {}, level: 9 }).level).toBe(1); expect(load({ v: 1, done: [], items: {}, level: 4 }).level).toBe(4)
  })
  it('suggests the next level after five letters, once', () => {
    const p = emptyProgress(); for (const l of 'באלח') p.more.push(levelKey(1, l)); expect(suggested(p, ALL)).toBeNull(); p.more.push(levelKey(1, 'ה')); expect(suggested(p, ALL)).toBe(2); p.more.push(levelKey(2, 'ה')); expect(suggested(p, ALL)).toBeNull(); p.level = 4; expect(suggested(p, ALL)).toBeNull()
  })
  it('gifts come in a fixed order and all can be made', () => { expect(giftsFor(0)).toBe(0); expect(giftsFor(3)).toBe(1); expect(giftsFor(22)).toBe(7); expect(giftsFor(23)).toBe(8); for (const g of GIFTS) expect(canMake(g), g).toBe(true) })
})

describe('games', () => {
  it('envelopes: other words never sound like the asked one', () => { for (const w of words) { const c = wordChoices(w); expect(c).toHaveLength(3); expect(c).toContain(w); expect(new Set(c.map(x => soundKey(x.text))).size).toBe(3) } expect(soundKey('לַח')).toBe(soundKey('לָךְ')); expect(soundKey('כַּד')).not.toBe(soundKey('יָד')) })
  it('envelopes: what waits for practice comes first', () => {
    const items = { word_dag: { id: 'word_dag', days: 0, last: '', due: '2026-12-25' }, word_gan: { id: 'word_gan', days: 1, last: '2026-12-20', due: '2026-12-21' }, word_yam: { id: 'word_yam', days: 3, last: '2026-12-24', due: '2027-01-01' } }
    many(() => { const r = envelopeRound(items, '2026-12-25').map(w => w.id); expect(r).toHaveLength(5); expect(r.slice(0, 2)).toEqual(['dag', 'gan']); expect(r).not.toContain('yam') })
  })
  it('bingo: eight letters that sound different; look-alikes only when both are mastered', () => many(() => {
    for (const known of [[], ['ב', 'א'], ALL]) { const b = bingoBoard(known, []); expect(new Set(b).size).toBe(8); for (const x of b) for (const y of b) if (x !== y) { expect(alikeSound(x, y), x + y).toBe(false); expect(alikeShape(x, y), x + y).toBe(false) } }
  }))
  it('bingo: three in a row wins', () => { expect(wonLine(new Set([4, 0]))).toBeNull(); expect(wonLine(new Set([4, 0, 8]))).toEqual([0, 4, 8]); expect(wonLine(new Set([1, 2, 4, 6]))).toEqual([2, 4, 6]) })
  it('bridge: look-alikes meet only after both are known', () => many(() => {
    for (const r of bridgeRounds(['ב', 'ד', 'ה'])) { expect(r.alike).toBe(false); expect(alikeShape(r.pair[0], r.pair[1])).toBe(false) }
    const r = bridgeRounds(['ד', 'ר', 'מ', 'ס', 'ב']); expect(r).toHaveLength(6); expect(r.some(x => x.alike)).toBe(true)
    for (const x of r) { expect(x.pair).toContain(x.target); expect(x.pair[0]).not.toBe(x.pair[1]); expect(ids.has(nameOf(x.target))).toBe(true); if (x.alike) expect(['דר', 'םס']).toContain([...x.pair].sort().join('')) }
  }))
  it('candles: eight letters, three different sounds each', () => many(() => { const r = candleRounds([]); expect(r).toHaveLength(8); for (const q of r) { expect(q.options).toHaveLength(3); expect(new Set(q.options.map(o => o.line)).size).toBe(3); expect(q.options.some(o => o.text === q.target)).toBe(true); for (const o of q.options) expect(ids.has(o.line), o.line).toBe(true) } }))
  it('knows when Chanukah is', () => { expect(chanukahLights(new Date(2026, 11, 4, 19))).toBe(1); expect(chanukahLights(new Date(2026, 11, 5, 12))).toBe(1); expect(chanukahLights(new Date(2026, 11, 11, 20))).toBe(8); expect(chanukahLights(new Date(2026, 11, 12, 20))).toBe(0); expect(chanukahLights(new Date(2026, 11, 25))).toBe(0) })
})

describe("the parents' page", () => {
  it('names everything in Hebrew', () => { for (const id of ['ב', 'ץ', 'word_dag', 'script_dag', 'pair_דר', 'm_kamatz', 'kב']) expect(itemName(id)).not.toMatch(/[a-z_]/) })
  it('sorts what is known from what needs practice', () => { const p = emptyProgress(); p.items = { a: { id: 'word_dag', days: 2, last: '', due: '' }, b: { id: 'ב', days: 0, last: '', due: '' }, c: { id: 'א', days: 1, last: '', due: '' } }; const s = summary(p); expect([s.mastered.length, s.practise.length, s.growing.length, s.wordsMastered]).toEqual([1, 1, 1, 1]) })
})
