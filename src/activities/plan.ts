import { LINES } from '../content/lines'
import { KEYS } from '../content/keys'
import { LETTERS, unlockedUnits } from '../content/letters'
import { soundOfWear, syllableLine, VOWEL_WORDS, wear, type Sound } from '../content/vowels'
import { WORDS, type Word } from '../content/words'
import { LEVELS } from '../learning/levels'
import { pickChoices } from '../learning/choices'
import { clusters, strip, units } from '../learning/hebrew'
import type { Item } from '../learning/mastery'
import { scriptAlike } from './script'

/** The shape a letter takes at the end of a word, taught together with it. ץ is a lesson of its own. */
export const FINALS: Record<string, { shape: string; name: string }> = { נ: { shape: 'ן', name: 'name_nun_sofit' }, מ: { shape: 'ם', name: 'name_mem_sofit' }, כ: { shape: 'ך', name: 'name_kaf_sofit' }, פ: { shape: 'ף', name: 'name_pe_sofit' } }
const BASE: Record<string, string> = { ן: 'נ', ם: 'מ', ך: 'כ', ף: 'פ', ץ: 'צ' }
export { KEYS }
export const PLAYABLE = Object.keys(KEYS)
const ids = new Set(LINES.map(l => l.id))
export const textOf = (id: string): string => LINES.find(l => l.id === id)!.text
/** The line that sounds a letter. */
export const soundOf = (letter: string): string => letter === 'ץ' ? 'end_tzadi' : `syl_${KEYS[letter]}`
export const sylText = (letter: string): string => textOf(soundOf(letter))

/** What the first minutes of a letter will need. */
export function linesOf(letter?: string): string[] { const k = letter && KEYS[letter]; return k ? [`story_${k}`, `name_${k}`, soundOf(letter), ...LINES.filter(l => l.id.startsWith(`syl_${k}_`)).map(l => l.id)].filter(id => ids.has(id)) : [] }

export interface Thing { id: string; letter: string }
export const THINGS: Thing[] = LINES.filter(l => l.id.startsWith('obj_')).map(l => { const t = strip(l.text); return { id: l.id.slice(4), letter: t.endsWith('ץ') ? 'ץ' : t[0] } })

type Rng = () => number
export function shuffle<T>(xs: T[], rng: Rng = Math.random): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Pictures a child could name with the other word: never shown together. */
const ALIKE = [['katar', 'rakevet'], ['kad', 'vaza']]

/** Three things that start with the sound and three that clearly do not. */
export function huntRound(target: string, rng: Rng = Math.random): Thing[] {
  const others = target === 'ץ' ? shuffle(LETTERS.map(l => l.id).filter(x => x !== 'צ'), rng).slice(0, 3) : pickChoices({ target, known: LETTERS.map(l => l.id), count: 4, kind: 'sound', solid: [], rng }).filter(x => x !== target)
  const mine = THINGS.filter(t => t.letter === target).map(t => t.id)
  const wrong = shuffle(THINGS.filter(t => others.includes(t.letter) && !ALIKE.some(p => p.includes(t.id) && p.some(x => mine.includes(x)))), rng)
  // One of each other sound first, then fill up.
  wrong.sort((a, b) => wrong.filter(x => x.letter === a.letter).indexOf(a) - wrong.filter(x => x.letter === b.letter).indexOf(b))
  return shuffle([...THINGS.filter(t => t.letter === target), ...wrong.slice(0, 3)], rng)
}

/** Letters of a word she has not met yet; soft ב כ פ are met separately from hard ones. They are shown and heard before the word is built. */
const SOFT = /^[בכפ]\u05BF$/
export const newUnits = (text: string, known: string[], met: string[] = []): string[] => { const ok = unlockedUnits(known); return [...new Set(units(text))].filter(u => !met.includes(`u${u}`) && (!ok.has(u) || SOFT.test(u))) }
/** What to show before a word is built, in reading order: each new letter in the piece where it sounds (סִי for י as well as for ס),
 *  and once for every letter that can be silent, where it is. `keys` are remembered as met. */
export function meetings(text: string, known: string[], met: string[] = []): { piece: string; at: number; keys: string[] }[] {
  const fresh = newUnits(text, known, met).map(u => `u${u}`), seen = new Set(met)
  return clusters(text).map((piece, at) => {
    const keys = pieceSound(piece) ? units(piece).map(u => `u${u}`).filter(k => fresh.includes(k) && !seen.has(k)) : [`s${units(piece)[0]}`].filter(k => !seen.has(k))
    keys.forEach(k => seen.add(k)); return { piece, at, keys }
  }).filter(x => x.keys.length)
}
const unmet = (w: Word, known: string[]) => { const ok = unlockedUnits(known); return new Set(units(w.text).filter(u => !ok.has(u))).size }
export interface Pick { items: Record<string, Item>; today: string; /** words shown lately, newest last */ recent?: string[]; /** which exercise the answers belong to: words in handwriting are remembered apart */ kind?: string; rng?: Rng }
/** Orders words for reading: fresh ones first, a missed one soon, and never the same few again and again. */
export function rankWords(pool: Word[], cost: (w: Word) => number, { items, today, recent = [], kind = 'word_', rng = Math.random }: Pick): Word[] {
  const score = (w: Word) => {
    const i = items[`${kind}${w.id}`], ago = recent.length - recent.lastIndexOf(w.id)
    return cost(w) + (recent.includes(w.id) ? 104 - ago * 8 : 0) + (!i ? 0 : i.due <= today ? -6 : 4 + i.days * 3) + rng() * 10
  }
  return pool.filter(w => ids.has(`word_${w.id}`)).map(w => [score(w), w] as const).sort((a, b) => a[0] - b[0]).map(x => x[1])
}
/** The letter opens one of the pieces she taps, so its taught sound is heard: פָּרָה for פּ (not כַּף), וָו for ו (not סוּס). */
export const heard = (text: string, letter: string): boolean => clusters(text).some(c => strip(c)[0] === letter && (!'בכפ'.includes(letter) || units(c)[0] === letter))
const EVERY_WORD = [...new Map([...WORDS, ...VOWEL_WORDS].map(w => [w.id, w])).values()]
/** Words with today's letter, as many and as long as her level asks for, with as few unmet letters as possible. */
export const wordsToBuild = (done: string[], target: string, pick: Pick, level = 2): Word[] => {
  const known = [...new Set([...done, target])], long = level >= 3
  const length = (w: Word) => { const n = clusters(w.text).length; return long ? Math.max(0, 3 - n) * 60 : Math.max(0, n - (level === 1 ? 2 : 3)) * 60 }
  const has = (w: Word) => [target, FINALS[target]?.shape, target === 'צ' && long ? 'ץ' : undefined].some(x => x && strip(w.text).includes(x))
  // Words with today's letter come before all others, however often they were seen. One of them has its taught sound, if there is one.
  const all = rankWords(long ? EVERY_WORD : WORDS, w => unmet(w, known) * (long ? 6 : 25) + length(w) + (!long && 'בכפ'.includes(target) && !units(w.text).includes(target) && !strip(w.text).includes(FINALS[target]?.shape ?? '-') ? 40 : 0), pick)
  const mine = all.filter(has), first = mine.find(w => heard(w.text, target)) ?? mine[0]
  return [...new Set([...(first ? [first] : []), ...mine, ...all])].slice(0, LEVELS[level - 1].words)
}
/** The letters of a word in handwriting, shuffled. A word of one letter only, like זז, gets another one, so there is something to choose. */
export function scriptTiles(own: string[], rng: Rng = Math.random): string[] {
  const all = [...own]
  if (new Set(own).size === 1) { const l = own[0], more = shuffle(LETTERS.map(x => x.id).filter(x => x !== l && !scriptAlike(l, x) && !LETTERS.find(q => q.id === l)?.looksLike.includes(x) && !LETTERS.find(q => q.id === l)?.soundsLike.includes(x)), rng)[0]; if (more) all.push(more) }
  for (let n = 0; n < 8; n++) { const s = shuffle(all, rng); if (s.slice(0, own.length).join() !== own.join()) return s }
  return all.reverse()
}
/** Level 3: the same letter with three different vowels. */
export function vowelQuestion(letter: string, rng: Rng = Math.random): { target: string; line: string; options: { text: string; line: string }[] } {
  const signs: [Sound, string][] = [['a', '\u05B8'], ['i', '\u05B4'], ['e', '\u05B5'], ...(letter === 'ו' ? [] : [['o', 'וֹ'], ['u', 'וּ']] as [Sound, string][])]
  const options = shuffle(signs, rng).slice(0, 3).map(([s, m]) => ({ text: wear(letter, m), line: soundOfWear(letter, s) }))
  return { ...{ target: options[0].text, line: options[0].line }, options: shuffle(options, rng) }
}

const SOUNDS: [RegExp, Sound][] = [[/[\u05B7\u05B8\u05B2]/, 'a'], [/\u05B4/, 'i'], [/[\u05B5\u05B6\u05B1]/, 'e'], [/[\u05B9\u05BA\u05B3]/, 'o'], [/\u05BB|\u05D5\u05BC/, 'u']]
/** What one tapped piece sounds like inside a word; null when it is silent (א, ה or ע without a vowel). Soft ב כ פ sound different. */
export function pieceSound(cluster: string): string | null {
  const nfd = cluster.normalize('NFD'), first = clusters(cluster)[0].normalize('NFD'), shape = strip(cluster)[0], hard = /^.[^\u05D0-\u05EA]*\u05BC/.test(nfd)
  const key = 'בכך'.includes(shape) && !hard ? (shape === 'ב' ? 'vet' : 'chaf') : 'פף'.includes(shape) && !hard ? 'fe' : KEYS[BASE[shape] ?? shape]
  const sound = SOUNDS.find(([r]) => r.test(nfd === first ? first : nfd))?.[1] ?? ''
  if (!key) return null
  const id = syllableLine(key, sound)
  return ids.has(id) ? id : null
}

/** The word's own pieces, shuffled, with one fair extra piece when she knows enough letters. */
export function wordTiles(word: string, known: string[], rng: Rng = Math.random, extra = 1): string[] {
  const own = clusters(word), letters = own.map(c => BASE[strip(c)[0]] ?? strip(c)[0])
  const fair = known.filter(k => k !== 'ץ' && KEYS[k] && !letters.includes(k) && letters.every(l => {
    const x = LETTERS.find(q => q.id === l)
    return !x?.soundsLike.includes(k) && !x?.looksLike.includes(k)
  }))
  const all = [...own, ...shuffle(fair, rng).slice(0, extra).map(sylText)]
  for (let n = 0; n < 8; n++) { const s = shuffle(all, rng); if (s.slice(0, own.length).join() !== own.join()) return s }
  return [...all].reverse()
}
