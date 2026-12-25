import { describe, expect, it } from 'vitest'
import { fileFor, vary } from '../src/audio/voice'
import { LINES } from '../src/content/lines'
import { ALEFBET, ORDER } from '../src/content/order'
import { LETTERS } from '../src/content/letters'
import { MARKS, SYLLABLES, VOWEL_WORDS } from '../src/content/vowels'
import { FINALS, pieceSound, wordTiles } from '../src/activities/plan'
import { scriptChoices, vowelRounds } from '../src/activities/extra'
import { SCRIPT, scriptAlike } from '../src/activities/script'
import { WORD_PEOPLE, WORD_THINGS } from '../src/activities/stories'
import { smooth, strokesOf, Tracer } from '../src/activities/strokes'
import { clusters } from '../src/learning/hebrew'
import { loadProgress } from '../src/learning/store'

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const line = (id: string) => LINES.some(l => l.id === id), ALL = LETTERS.map(l => l.id)

describe('vowel marks', () => {
  it.each(MARKS.map(m => [m.id, m] as const))('%s: fair questions, each choice with its own sound', (_, m) => {
    expect(line(`mark_${m.id}`)).toBe(true); expect(m.words.length).toBeGreaterThan(4)
    for (let s = 1; s < 80; s++) for (const known of [[], ['ב', 'א'], ALL]) {
      const rounds = vowelRounds(m, known, seeded(s)); expect(rounds).toHaveLength(4)
      for (const r of rounds) {
        expect(r.options).toHaveLength(3); expect(r.options.map(o => o.text)).toContain(r.target)
        expect(new Set(r.options.map(o => o.line)).size, r.options.map(o => o.text).join()).toBe(3)
        expect(r.options.find(o => o.text === r.target)!.line).toBe(r.line)
        for (const o of r.options) expect(line(o.line), `${o.text} ${o.line}`).toBe(true)
      }
    }
  })
  it.each(VOWEL_WORDS.map(w => [w.text, w] as const))('%s can be built, heard and seen', (_, w) => {
    expect(line(`word_${w.id}`)).toBe(true); expect(w.id in WORD_THINGS || w.id in WORD_PEOPLE, w.id).toBe(true)
    const own = clusters(w.text); expect(own.join('').normalize('NFC')).toBe(w.text.normalize('NFC')); expect(own.length).toBeGreaterThan(1)
    for (const c of own) { const p = pieceSound(c); if (p === null) expect('אהע', `${w.text} ${c}`).toContain(c[0]); else expect(line(p)).toBe(true) }
    const t = wordTiles(w.text, ALL, seeded(3)); for (const c of own) expect(t).toContain(c)
  })
  it('keeps a quiet ו or י with its letter, and hears the right vowel', () => {
    const say = (t: string) => clusters(t).map(pieceSound)
    expect(say('סִיר')).toEqual(['syl_samech_i', 'end_resh']); expect(say('סוּס')).toEqual(['syl_samech_u', 'end_samech']); expect(say('כּוֹס')).toEqual(['syl_kof_o', 'end_samech'])
    expect(say('עֵץ')).toEqual(['syl_alef_e', 'end_tzadi']); expect(say('חֲמוֹר')).toEqual(['syl_chet', 'syl_mem_o', 'end_resh']); expect(say('אֳנִיָּה')).toEqual(['syl_alef_o', 'syl_nun_i', 'syl_yod', null])
    expect(say('אוֹר')).toEqual(['syl_alef_o', 'end_resh']); expect(say('קַו')).toHaveLength(2)
  })
  it('has eighty new syllables, each once', () => { expect(SYLLABLES).toHaveLength(80); expect(new Set(SYLLABLES.map(s => s.text)).size).toBe(80) })
})

describe('handwriting', () => {
  it('has every letter and final form', () => { expect(Object.keys(SCRIPT).sort()).toEqual([...ALL, 'ך', 'ם', 'ן', 'ף', 'ץ'].sort()) })
  it.each(Object.keys(SCRIPT))('%s can be traced, also by a shaky or fast finger', l => {
    for (const every of [1, 5]) {
      const t = new Tracer(`k${l}`), rnd = seeded(5)
      for (const s of strokesOf(`k${l}`).map(smooth)) { t.lift(); s.forEach((p, i) => { if (i % every === 0 || i === s.length - 1) t.move([p[0] + (rnd() - 0.5) * 7, p[1] + (rnd() - 0.5) * 7]) }) }
      expect(t.done, l).toBe(true)
    }
  })
  it.each(ALL)('%s: three choices that do not look alike', l => {
    for (let s = 1; s < 60; s++) { const c = scriptChoices(l, seeded(s)); expect(new Set(c).size).toBe(3); expect(c).toContain(l); for (const a of c) for (const b of c) if (a !== b) expect(scriptAlike(a, b), a + b).toBe(false) }
  })
  it('names the final forms', () => { for (const f of Object.values(FINALS)) expect(line(f.name)).toBe(true) })
})

describe('different wordings', () => {
  it('never says the same one twice in a row, and uses only recorded ones', () => {
    for (const id of ['say_next', 'yes_1']) { let last = ''; for (let n = 0; n < 60; n++) { const x = vary(id); expect(x).not.toBe(last); expect(fileFor(x)).not.toBeNull(); last = x } }
  })
  it('has at least two ways to say each, once recorded', () => {
    for (const id of ['say_next', 'say_again', 'say_build', 'say_trace', 'say_hunt', 'say_looking', 'say_colour', 'say_share', 'yes_1']) { const seen = new Set<string>(); for (let n = 0; n < 60; n++) seen.add(vary(id, Math.random, false)); expect(seen.size, id).toBeGreaterThan(1) }
  })
  it('leaves other lines alone', () => { expect(vary('say_hunt_end')).toBe('say_hunt_end'); expect(vary('story_bet')).toBe('story_bet') })
})

it('opens progress saved before these lessons existed', () => {
  const old = { getItem: () => JSON.stringify({ v: 1, done: ['ב'], items: {} }), setItem() {} } as unknown as Storage
  expect(loadProgress(old)).toEqual({ v: 1, done: ['ב'], items: {}, more: [], recent: [], level: 2 })
})
it('lists every place in alphabet order', () => { expect([...ALEFBET].sort()).toEqual([...ORDER].sort()); expect(ALEFBET).toEqual([...ALEFBET].sort((a, b) => a.localeCompare(b, 'he'))) })
