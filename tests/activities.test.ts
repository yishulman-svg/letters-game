import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, statSync } from 'node:fs'
import { LINES } from '../src/content/lines'
import { LETTERS } from '../src/content/letters'
import { wordsFor } from '../src/content/words'
import { clusters } from '../src/learning/hebrew'
import { answer, newItem } from '../src/learning/mastery'
import { huntRound, KEYS, pieceSound, PLAYABLE, sylText, THINGS, wordsToBuild, wordTiles } from '../src/activities/plan'
import { smooth, STROKES, Tracer, type Pt } from '../src/activities/strokes'
import { PLACES } from '../src/world/map'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const L = (id: string) => LETTERS.find(l => l.id === id)!

describe('voice files', () => {
  it('has a real file for every line, and nothing else', () => {
    for (const l of LINES) { const f = `public/audio/${l.id}.mp3`; expect(existsSync(f), f).toBe(true); expect(statSync(f).size).toBeGreaterThan(2000) }
    expect(readdirSync('public/audio')).toHaveLength(LINES.length)
  })
})
describe('every playable letter', () => {
  it('matches the places on the map', () => expect(PLACES.map(p => p.id)).toEqual(PLAYABLE))
  it.each(PLAYABLE)('%s has a story, a sound, a name, strokes and three things', id => {
    for (const k of ['story', 'syl', 'name']) expect(LINES.some(l => l.id === `${k}_${KEYS[id]}`)).toBe(true)
    expect(STROKES[id].length).toBeGreaterThan(0)
    expect(THINGS.filter(t => t.letter === id)).toHaveLength(3)
  })
})
describe('sound hunt', () => {
  it.each(PLAYABLE)('%s: three right, three wrong, never a sound-alike', id => {
    for (let s = 1; s < 60; s++) {
      const r = huntRound(id, seeded(s)), wrong = r.filter(t => t.letter !== id)
      expect(r).toHaveLength(6); expect(new Set(r.map(t => t.id)).size).toBe(6); expect(wrong).toHaveLength(3)
      for (const w of wrong) expect(L(id).soundsLike).not.toContain(w.letter)
    }
  })
})
describe('word building', () => {
  it('cuts words into letters with their marks', () => {
    expect(clusters('בָּאָה')).toHaveLength(3); expect(clusters('חַלָּה').join('')).toBe('חַלָּה'.normalize('NFC').normalize('NFD').normalize('NFC'))
  })
  it('uses only words she can read, today\'s letter first', () => {
    expect(wordsToBuild([], 'ב', {}, '2026-12-25')).toEqual([])
    expect(wordsToBuild(['ב'], 'א', {}, '2026-12-25').map(w => w.id)).toEqual(['aba', 'ba'])
    expect(wordsToBuild(['ב', 'א', 'ל'], 'ח', {}, '2026-12-25').map(w => w.id)).toEqual(['ach', 'lach'])
    expect(wordsToBuild(['ב', 'א', 'ל', 'ח'], 'ה', {}, '2026-12-25').map(w => w.id)).toEqual(['baa', 'chala'])
  })
  it('offers a missed word again before a new one', () => {
    const items = { word_ba: answer(newItem('word_ba'), false, '2026-12-25'), word_aba: answer(newItem('word_aba'), true, '2026-12-25') }
    expect(wordsToBuild(['ב', 'א'], 'ל', items, '2026-12-25')[0].id).toBe('ba')
  })
  it('sounds each piece, and keeps a closing א or ה silent', () => {
    const say = (t: string) => clusters(t).map(pieceSound)
    expect(say('אַבָּא')).toEqual(['syl_alef', 'syl_bet', null]); expect(say('אָח')).toEqual(['syl_alef', 'end_chet'])
    expect(say('חַלָּה')).toEqual(['syl_chet', 'syl_lamed', null])
  })
  it('gives all needed tiles, unsolved, and only a fair extra', () => {
    for (const w of wordsFor(PLAYABLE)) for (let s = 1; s < 40; s++) {
      const own = clusters(w.text), t = wordTiles(w.text, PLAYABLE, seeded(s)), rest = [...t]
      for (const c of own) { const i = rest.indexOf(c); expect(i, w.text).toBeGreaterThan(-1); rest.splice(i, 1) }
      expect(rest.length).toBeLessThanOrEqual(1); expect(t.slice(0, own.length).join()).not.toBe(own.join())
      for (const x of rest) { const k = PLAYABLE.find(p => sylText(p) === x)!; for (const c of own) { expect(L(c[0]).soundsLike).not.toContain(k); expect(L(c[0]).looksLike).not.toContain(k) } }
    }
  })
})
describe('tracing', () => {
  it.each(PLAYABLE)('%s can be written along its strokes, even with a shaky or fast finger', id => {
    for (const every of [1, 5]) {
      const t = new Tracer(id), rnd = seeded(3)
      for (const s of STROKES[id].map(smooth)) { t.lift(); s.forEach((p, i) => { if (i % every === 0 || i === s.length - 1) t.move([p[0] + (rnd() - 0.5) * 8, p[1] + (rnd() - 0.5) * 8]) }) }
      expect(t.done, `${id} step ${every}`).toBe(true)
    }
  })
  it('does not accept the wrong direction or a scribble elsewhere', () => {
    const t = new Tracer('ל')
    for (const p of [...smooth(STROKES['ל'][0])].reverse().slice(0, 30)) t.move(p)
    expect(t.reached).toBe(0)
    for (let i = 0; i < 50; i++) t.move([90, 95 - i / 10] as Pt)
    expect(t.stroke).toBe(0); expect(t.reached).toBe(0)
  })
  it('continues where she stopped after lifting her finger', () => {
    const t = new Tracer('ל'), s = smooth(STROKES['ל'][0])
    s.slice(0, 20).forEach(p => t.move(p)); const r = t.reached; t.lift(); t.move([95, 95]); t.lift()
    expect(t.reached).toBe(r); s.slice(r).forEach(p => t.move(p)); expect(t.done).toBe(true)
  })
})
