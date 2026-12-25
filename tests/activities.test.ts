import { canMake } from '../src/world/things'
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { LINES } from '../src/content/lines'
import { LETTERS } from '../src/content/letters'
import { WORDS, wordsFor } from '../src/content/words'
import { clusters } from '../src/learning/hebrew'
import { answer, newItem } from '../src/learning/mastery'
import recorded from '../src/content/recorded.json'
import same from '../src/content/same-sound.json'
import { fileFor } from '../src/audio/voice'
import { SCENES, WORD_PEOPLE, WORD_THINGS } from '../src/activities/stories'
import { CAST } from '../src/world/cast'
import { ORDER } from '../src/content/order'
import { FINALS, huntRound, KEYS, pieceSound, PLAYABLE, soundOf, sylText, textOf, THINGS, wordsToBuild, wordTiles } from '../src/activities/plan'
import { smooth, STROKES, Tracer, type Pt } from '../src/activities/strokes'
import { VOWEL_WORDS } from '../src/content/vowels'
import { PLACES } from '../src/world/map'

const PICK = (over: object = {}) => ({ items: {}, today: '2026-12-25', rng: () => 0.5, ...over })
const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647
const L = (id: string) => LETTERS.find(l => l.id === id)!

describe('voice files', () => {
  it('lists exactly the recordings that exist, each for a real line', () => {
    const files = readdirSync('public/audio').map(f => f.replace('.mp3', '')).sort()
    expect(recorded).toEqual(files)
    for (const f of files) { expect(LINES.some(l => l.id === f), f).toBe(true); expect(statSync(`public/audio/${f}.mp3`).size).toBeGreaterThan(2000) }
  })
})
describe('voice without a recording', () => {
  it('reuses a recording with the same sound or the same words, never a different one', () => {
    expect(fileFor('syl_ayin')).toBe('syl_alef'); expect(fileFor('word_banana')).toBe('obj_banana'); expect(fileFor('syl_bet')).toBe('syl_bet')
    for (const l of LINES) { const f = fileFor(l.id); if (f && f !== l.id && !(same as Record<string, string>)[l.id]) expect(textOf(f)).toBe(l.text) }
    for (const [a, b] of Object.entries(same)) { expect(LINES.some(l => l.id === a), a).toBe(true); expect(LINES.some(l => l.id === b), b).toBe(true) }
  })
})
describe('scenes', () => {
  it('has a scene for every letter after the first five, and only models that exist', () => {
    expect(Object.keys(SCENES).sort()).toEqual(ORDER.slice(5).sort())
    const src = readFileSync('src/activities/stories.ts', 'utf8')
    for (const m of src.matchAll(/thing\('(\w+)'/g)) expect(canMake(m[1]), m[1]).toBe(true)
    for (const m of src.matchAll(/person\('(\w+)'/g)) expect(m[1] in CAST || existsSync(`public/models/${m[1]}.glb`), m[1]).toBe(true)
    for (const w of [...Object.keys(WORD_THINGS), ...Object.keys(WORD_PEOPLE)]) expect([...WORDS, ...VOWEL_WORDS].some(x => x.id === w), w).toBe(true)
    for (const t of Object.values(WORD_THINGS)) expect(canMake(t), t).toBe(true)
  })
})
describe('every playable letter', () => {
  it('covers all letters in class order', () => { expect(PLACES.map(p => p.id)).toEqual(ORDER); expect([...PLAYABLE].sort()).toEqual([...ORDER].sort()); expect(ORDER.slice(0, 22)).toEqual(LETTERS.map(l => l.id)) })
  it.each(ORDER)('%s has a story, a sound, a name, strokes and three things', id => {
    for (const k of [`story_${KEYS[id]}`, `name_${KEYS[id]}`, soundOf(id)]) expect(LINES.some(l => l.id === k), k).toBe(true)
    expect(STROKES[id].length).toBeGreaterThan(0); expect(textOf(`story_${KEYS[id]}`)).toContain(':')
    const things = THINGS.filter(t => t.letter === id); expect(things).toHaveLength(3)
    // "starts with נָ": the first vowel must be the sound she is listening for
    if (id !== 'ץ') for (const t of things) expect(clusters(textOf(`obj_${t.id}`))[0].normalize('NFD'), t.id).toMatch(/[\u05B2\u05B7\u05B8]/)
  })
  it('writes and names the final forms', () => { for (const f of Object.values(FINALS)) { expect(STROKES[f.shape]).toBeDefined(); expect(textOf(f.name)).toContain('סוֹפִית') } })
  it('works for every letter even when it is the very first one played', () => {
    for (const id of ORDER) {
      expect(huntRound(id).length, id).toBe(6)
      const ws = wordsToBuild([], id, PICK()); expect(ws, id).toHaveLength(2); expect(ws[0].text, id).toMatch(new RegExp(`[${id}${FINALS[id]?.shape ?? ''}]`))
      for (const w of ws) expect(wordTiles(w.text, [id]).length, id).toBeGreaterThan(1)
    }
  })
})
describe('sound hunt', () => {
  it.each(ORDER)('%s: three right, three wrong, never a sound-alike', id => {
    for (let s = 1; s < 60; s++) {
      const r = huntRound(id, seeded(s)), wrong = r.filter(t => t.letter !== id)
      expect(r).toHaveLength(6); expect(new Set(r.map(t => t.id)).size).toBe(6); expect(wrong).toHaveLength(3)
      if (id !== 'ץ') for (const w of wrong) expect(L(id).soundsLike).not.toContain(w.letter)
    }
  })
})
describe('word building', () => {
  it('cuts words into letters with their marks', () => {
    expect(clusters('בָּאָה')).toHaveLength(3); expect(clusters('חַלָּה').join('')).toBe('חַלָּה'.normalize('NFC').normalize('NFD').normalize('NFC'))
  })
  it('starts with today\'s letter, in words made of letters she knows', () => {
    const known = (done: string[], id: string) => wordsFor([...done, id]).map(w => w.id)
    for (let n = 1; n < 40; n++) for (const [done, id] of [[['ב'], 'א'], [['ב', 'א', 'ל'], 'ח'], [['ב', 'א', 'ל', 'ח'], 'ה']] as [string[], string][]) {
      const ws = wordsToBuild(done, id, PICK({ rng: seeded(n) }))
      expect(new Set(ws.map(w => w.id)).size).toBe(2); for (const w of ws) { expect(w.text).toContain(id); expect(known(done, id)).toContain(w.id) }
    }
  })
  it('does not give the same few words again and again', () => {
    const recent: string[] = [], rng = seeded(7), items: Record<string, ReturnType<typeof newItem>> = {}
    // she misses every word, on one single day: the hardest case
    for (let n = 0; n < 12; n++) for (const w of wordsToBuild(['ב', 'א', 'ל', 'ה'], 'ח', { items, today: '2026-12-25', recent, rng })) {
      expect(recent.slice(-3), `round ${n}`).not.toContain(w.id)
      recent.push(w.id); items[`word_${w.id}`] = answer(items[`word_${w.id}`] ?? newItem(`word_${w.id}`), false, '2026-12-25')
    }
    expect(new Set(recent).size).toBeGreaterThan(5)
  })
  it('sounds each piece, and keeps a closing א or ה silent', () => {
    const say = (t: string) => clusters(t).map(pieceSound)
    expect(say('אַבָּא')).toEqual(['syl_alef', 'syl_bet', null]); expect(say('אָח')).toEqual(['syl_alef', 'end_chet'])
    expect(say('חַלָּה')).toEqual(['syl_chet', 'syl_lamed', null])
  })
  it('gives every letter from א on a word made only of letters she knows, once ב and ל are past', () => {
    ORDER.forEach((id, i) => { if (!'בל'.includes(id)) { const w = wordsToBuild(ORDER.slice(0, i), id, PICK()); expect(w[0].text, id).toMatch(new RegExp(`[${id}${FINALS[id]?.shape ?? ''}]`)); expect(wordsFor(ORDER.slice(0, i + 1)), id).toContainEqual(w[0]) } })
  })
  it('has a voice line for every word and every sounded piece', () => {
    for (const w of wordsFor(ORDER)) {
      expect(LINES.find(l => l.id === `word_${w.id}`)?.text, w.id).toBe(w.text)
      for (const c of clusters(w.text)) if (pieceSound(c) === null) expect('אהע', `${w.text} ${c}`).toContain(c[0])
    }
  })
  it('knows soft letters from hard ones', () => { expect(pieceSound('בָּ')).toBe('syl_bet'); expect(pieceSound('בָ')).toBe('syl_vet'); expect(pieceSound('ךְ')).toBe('end_chaf'); expect(pieceSound('ף')).toBe('end_fe'); expect(pieceSound('ץ')).toBe('end_tzadi') })
  it('gives all needed tiles, unsolved, and only a fair extra', () => {
    for (const w of wordsFor(ORDER)) for (let s = 1; s < 40; s++) {
      const own = clusters(w.text), t = wordTiles(w.text, ORDER, seeded(s)), rest = [...t]
      for (const c of own) { const i = rest.indexOf(c); expect(i, w.text).toBeGreaterThan(-1); rest.splice(i, 1) }
      expect(rest.length).toBeLessThanOrEqual(1); expect(t.slice(0, own.length).join()).not.toBe(own.join())
      for (const x of rest) { const k = ORDER.find(p => sylText(p) === x)!; for (const c of own) { const l = LETTERS.find(q => q.id === c[0] || q.final === c[0])!; expect(l.soundsLike).not.toContain(k); expect(l.looksLike).not.toContain(k) } }
    }
  })
})
describe('tracing', () => {
  it.each(Object.keys(STROKES))('%s can be written along its strokes, even with a shaky or fast finger', id => {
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
