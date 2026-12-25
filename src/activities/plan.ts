import { LINES } from '../content/lines'
import { LETTERS } from '../content/letters'
import { wordsFor, type Word } from '../content/words'
import { pickChoices } from '../learning/choices'
import { clusters, hasVowel, strip } from '../learning/hebrew'
import type { Item } from '../learning/mastery'

/** File-name part of each letter that can be played. */
export const KEYS: Record<string, string> = { ב: 'bet', א: 'alef', ל: 'lamed', ח: 'chet', ה: 'he', נ: 'nun', ק: 'kof', ש: 'shin', ר: 'resh', מ: 'mem', ת: 'tav', י: 'yod', כ: 'kaf', ד: 'dalet', ג: 'gimel', ע: 'ayin', פ: 'pe', ו: 'vav', צ: 'tzadi', ז: 'zayin', ט: 'tet', ס: 'samech', ץ: 'tzadi_sofit' }
/** The shape a letter takes at the end of a word, taught together with it. ץ is a lesson of its own. */
export const FINALS: Record<string, { shape: string; name: string }> = { נ: { shape: 'ן', name: 'name_nun_sofit' }, מ: { shape: 'ם', name: 'name_mem_sofit' }, כ: { shape: 'ך', name: 'name_kaf_sofit' }, פ: { shape: 'ף', name: 'name_pe_sofit' } }
const BASE: Record<string, string> = { ן: 'נ', ם: 'מ', ך: 'כ', ף: 'פ', ץ: 'צ' }
export const PLAYABLE = Object.keys(KEYS)
const ids = new Set(LINES.map(l => l.id))
export const textOf = (id: string): string => LINES.find(l => l.id === id)!.text
/** The line that sounds a letter. */
export const soundOf = (letter: string): string => letter === 'ץ' ? 'end_tzadi' : `syl_${KEYS[letter]}`
export const sylText = (letter: string): string => textOf(soundOf(letter))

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

/** Up to two words: first those that use today's letter, then those due for review. */
export function wordsToBuild(done: string[], target: string, items: Record<string, Item>, today: string): Word[] {
  const score = (w: Word) => {
    const i = items[`word_${w.id}`]
    return (strip(w.text).includes(target) ? 0 : 100) + (!i ? 10 : i.due <= today ? 0 : 20 + i.days)
  }
  return wordsFor([...new Set([...done, target])]).filter(w => ids.has(`word_${w.id}`)).sort((a, b) => score(a) - score(b)).slice(0, 2)
}

/** What one tapped piece sounds like inside a word; null when it is silent (א, ה or ע without a vowel). Soft ב כ פ sound different. */
export function pieceSound(cluster: string): string | null {
  const shape = strip(cluster), hard = cluster.normalize('NFD').includes('\u05BC')
  const key = 'בכך'.includes(shape) && !hard ? (shape === 'ב' ? 'vet' : 'chaf') : 'פף'.includes(shape) && !hard ? 'fe' : KEYS[BASE[shape] ?? shape]
  const id = `${hasVowel(cluster) ? 'syl' : 'end'}_${key}`
  return key && ids.has(id) ? id : null
}

/** The word's own pieces, shuffled, with one fair extra piece when she knows enough letters. */
export function wordTiles(word: string, known: string[], rng: Rng = Math.random): string[] {
  const own = clusters(word), letters = own.map(c => BASE[strip(c)] ?? strip(c))
  const fair = known.filter(k => k !== 'ץ' && KEYS[k] && !letters.includes(k) && letters.every(l => {
    const x = LETTERS.find(q => q.id === l)
    return !x?.soundsLike.includes(k) && !x?.looksLike.includes(k)
  }))
  const all = [...own, ...shuffle(fair, rng).slice(0, 1).map(sylText)]
  for (let n = 0; n < 8; n++) { const s = shuffle(all, rng); if (s.slice(0, own.length).join() !== own.join()) return s }
  return [...all].reverse()
}
