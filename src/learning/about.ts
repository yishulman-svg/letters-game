import type { Pt } from '../activities/strokes'
import { CHOICES } from '../content/talks'

/** What she told the people of the village. It stays in this device, in a place of its own, and a parent can see and erase it. */
export type Choosing = 'color' | 'fruit' | 'animal' | 'hobby' | 'cat'
export type Topic = 'name' | Choosing | 'letter' | 'mood' | 'age' | 'apples'
export interface About {
  name?: string; /** the letters of her name as she wrote them, each in a 100 by 100 box; an empty one is a space */ ink?: Pt[][][]
  /** the id of a ready answer, or any other word she wrote */ color?: string; fruit?: string; animal?: string; hobby?: string; /** what she called the cat */ cat?: string
  letter?: string; age?: number; apples?: number
  /** the day on which a question was answered or left: the same one does not come back that day */ asked?: Partial<Record<Topic, string>>
  /** the day on which somebody last showed that the village remembers */ told?: string
}
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export const ABOUT = 'letters-game-about'
export const MAX_NAME = 12
export const LETTER_TOPICS: Topic[] = ['name', 'color', 'fruit', 'animal', 'cat', 'letter', 'hobby', 'mood'], NUMBER_TOPICS: Topic[] = ['age', 'apples']
const WORD = /^[א-ת]+( [א-ת]+)*$/
export const isWord = (x: unknown): x is string => typeof x === 'string' && x.length <= MAX_NAME && WORD.test(x)
const isInk = (x: unknown): x is Pt[][][] => Array.isArray(x) && x.length <= MAX_NAME && x.every(l => Array.isArray(l) && l.every(s => Array.isArray(s) && s.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))))
export function readAbout(text: string | null): About {
  try {
    const a = JSON.parse(text ?? 'null'), out: About = {}; if (!a || typeof a !== 'object') return out
    if (isWord(a.name)) { out.name = a.name; if (isInk(a.ink)) out.ink = a.ink }
    for (const k of ['color', 'fruit', 'animal', 'hobby', 'cat'] as const) if (typeof a[k] === 'string' && (isWord(a[k]) || CHOICES[k].some(c => c.id === a[k]))) out[k] = a[k]
    if (typeof a.letter === 'string' && /^[א-ת]$/.test(a.letter)) out.letter = a.letter
    if (Number.isInteger(a.age) && a.age >= 3 && a.age <= 9) out.age = a.age
    if (Number.isInteger(a.apples) && a.apples >= 1 && a.apples <= 9) out.apples = a.apples
    if (a.asked && typeof a.asked === 'object') out.asked = Object.fromEntries(Object.entries(a.asked).filter(([, d]) => typeof d === 'string'))
    if (typeof a.told === 'string') out.told = a.told
    return out
  } catch { return {} }
}
export const loadAbout = (store: Store | null): About => { try { return readAbout(store?.getItem(ABOUT) ?? null) } catch { return {} } }
export function saveAbout(a: About, store: Store | null): boolean {
  try { if (!store) return false; if (Object.keys(a).length) store.setItem(ABOUT, JSON.stringify(a)); else store.removeItem(ABOUT); return true } catch { return false }
}
/** What can be asked now. How she feels is never kept, so it may be asked again on another day, once the others are known. `near`: what the person beside her would like to know. */
export function nextTopic(a: About, world: 'letters' | 'numbers', today: string, near?: Topic): Topic | undefined {
  const open = (world === 'letters' ? LETTER_TOPICS : NUMBER_TOPICS).filter(t => (t === 'mood' || a[t] === undefined) && a.asked?.[t] !== today)
  return open[0] === 'name' ? 'name' : near && open.includes(near) ? near : open[0]
}
/** Something the village remembers from another day, a different thing every time; at most once a day. */
export function memory(a: About, today: string, rng = Math.random): Exclude<Topic, 'mood' | 'age' | 'apples'> | undefined {
  if (a.told === today) return undefined
  const known = (['name', 'color', 'fruit', 'animal', 'hobby', 'cat', 'letter'] as const).filter(t => a[t] !== undefined && a.asked?.[t] !== today)
  return known[Math.floor(rng() * known.length)]
}
/** Her own lines, light enough to keep. */
export const lighten = (letter: Pt[][]): Pt[][] => letter.map(s => s.filter((_, i) => i === 0 || i === s.length - 1 || i % Math.ceil(s.length / 40) === 0).map(([x, y]): Pt => [Math.round(x), Math.round(y)]))
