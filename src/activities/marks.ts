import { LINES } from '../content/lines'
import { SIGNS, soundOfWear, VOWEL_WORDS, wear, type Sign, type Sound } from '../content/vowels'
import { WORDS, type Word } from '../content/words'
import { clusters, strip } from '../learning/hebrew'
import type { Item } from '../learning/mastery'
import { rankWords, shuffle, type Pick } from './plan'

type Rng = () => number
const ids = new Set(LINES.map(l => l.id)), byId = new Map(SIGNS.map(s => [s.id, s]))
export interface MarkOption { text: string; sign: Sign; /** what it sounds like on this letter; null when there is no line for it */ line: string | null }
/** `sound`: which one says this? Marks that sound the same are never offered together. `name`: which one wears the mark with this name? Then its twin may stand beside it. */
export interface MarkQuestion { kind: 'sound' | 'name'; target: MarkOption; options: MarkOption[] }

/** The marks this letter can wear in a question. שווא needs a letter whose bare sound is known, חטף a throat letter, and ו has none with another ו. */
export function signsFor(letter: string): Sign[] {
  return SIGNS.filter(s => s.id.startsWith('chataf') ? 'אהחע'.includes(letter) : s.id === 'shva' ? !'אהעו'.includes(letter) && ids.has(soundOfWear(letter, '')) : letter !== 'ו' || !['cholam', 'shuruk', 'kubutz'].includes(s.id))
}
/** Which mark needs practice most: missed ones, then ones whose day has come, new ones, and at last the ones she knows. Each is remembered on its own, as "m_patach". */
export function rankSigns(signs: Sign[], items: Record<string, Item>, today: string, rng: Rng = Math.random): Sign[] {
  const score = (s: Sign) => { const i = items[`m_${s.id}`]; return (!i ? 12 : i.days === 0 ? 0 : i.due <= today ? 8 : 24 + i.days * 6) + rng() * 8 }
  return signs.map(s => [score(s), s] as const).sort((a, b) => a[0] - b[0]).map(x => x[1])
}
/** Level 3: two questions by sound and two by name, about four different marks. Between the two by sound each pair changes over: קמץ and פתח, צירי and סגול, שורוק and קובוץ. */
export function markQuestions(letter: string, items: Record<string, Item>, today: string, rng: Rng = Math.random): MarkQuestion[] {
  const mine = signsFor(letter), ranked = rankSigns(mine, items, today, rng), used = new Set<string>(), shown = new Map<Sound, string>(), out: MarkQuestion[] = []
  const option = (sign: Sign): MarkOption => { const line = soundOfWear(letter, sign.sound); return { text: wear(letter, sign.sign), sign, line: ids.has(line) ? line : null } }
  const vowels = mine.filter(s => s.sound && !s.id.startsWith('chataf'))
  for (let n = 0; n < 2; n++) {
    const changed = (s: Sign) => !vowels.some(v => v.sound === s.sound && v.id !== s.id) || shown.get(s.sound) !== s.id
    const target = ranked.find(s => vowels.includes(s) && !used.has(s.id) && changed(s))!; used.add(target.id)
    const picked = [...new Set(vowels.map(v => v.sound))].map(sound => sound === target.sound ? target : shuffle(vowels.filter(v => v.sound === sound && changed(v)), rng)[0])
    for (const s of picked) shown.set(s.sound, s.id)
    out.push({ kind: 'sound', target: option(target), options: shuffle([target, ...shuffle(picked.filter(s => s !== target), rng).slice(0, 2)], rng).map(option) })
  }
  for (let n = 0; n < 2; n++) {
    const target = ranked.find(s => !used.has(s.id))!; used.add(target.id)
    const twin = mine.find(s => s.id === target.twin), rest = shuffle(mine.filter(s => s !== target && s !== twin), rng)
    out.push({ kind: 'name', target: option(target), options: shuffle([target, ...(twin ? [twin] : []), ...rest].slice(0, 3), rng).map(option) })
  }
  return out
}

const QUIET = ['shva', 'chataf_patach', 'chataf_segol', 'chataf_kamatz']
/** Where in the word this mark is; -1 when it is not there exactly once. The two dots inside a final ך are only the way it is written. */
export function placeOf(word: string, sign: Sign): number {
  const at = clusters(word).map((c, i) => c.normalize('NFD').includes(sign.sign) && !strip(c).startsWith('ך') ? i : -1).filter(i => i >= 0)
  return at.length === 1 ? at[0] : -1
}
const EVERY = [...new Map([...WORDS, ...VOWEL_WORDS].map(w => [w.id, w])).values()]
/** A word with a שווא or a חטף, to find it in: the mark that needs it most, and today's letter if there is such a word. */
export function quietWord(letter: string, pick: Pick): { word: Word; sign: Sign; at: number } {
  const sign = rankSigns(QUIET.map(id => byId.get(id)!), pick.items, pick.today, pick.rng)[0]
  const word = rankWords(EVERY.filter(w => placeOf(w.text, sign) >= 0), w => strip(w.text).includes(letter) ? 0 : 30, pick)[0]
  return { word, sign, at: placeOf(word.text, sign) }
}
