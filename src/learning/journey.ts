import { BOOKS, bookKey } from '../content/books'
import { nextStall } from '../numbers/plan'
import { taskOf } from '../numbers/plan'
import { starsOf } from './levels'
import type { Item } from './mastery'
import type { Progress } from './store'

export type Rng = () => number
/** The journey of the day: remember something old, learn something new, and read. Afterwards there is a natural place to stop. */
export type Stop = { kind: 'warm' } | { kind: 'place' | 'stall' | 'book' | 'game'; id: string }

const JOURNEY = /^j:/
export const journeys = (p: Pick<Progress, 'more'>): number => p.more.filter(x => JOURNEY.test(x)).length
/** The name under which a finished journey is kept. There can be more than one in a day. */
export function journeyKey(p: Pick<Progress, 'more'>, today: string): string { let n = 1; while (p.more.includes(`j:${today}:${n}`)) n++; return `j:${today}:${n}` }

/** What can be asked in the warm-up: a word, a letter by its name, or an exercise. */
export type Ask = { kind: 'word' | 'letter' | 'sum'; id: string; item: string }
export function askOf(i: Item): Ask | null {
  if (i.id.startsWith('word_')) return { kind: 'word', id: i.id.slice(5), item: i.id }
  if (/^game_[א-ת]$/.test(i.id)) return { kind: 'letter', id: i.id.slice(5), item: i.id }
  const t = i.id.startsWith('n_') ? taskOf(i.id) : null
  return t && (t.kind === 'add' || t.kind === 'sub') ? { kind: 'sum', id: i.id, item: i.id } : null
}
/** Whatever has waited longest comes first, and the kinds take turns: mixing them makes remembering stronger. */
export function warmUp(items: Record<string, Item>, today: string, count = 5): Ask[] {
  const due = Object.values(items).filter(i => i.due <= today).sort((a, b) => a.due.localeCompare(b.due) || a.days - b.days || a.id.localeCompare(b.id)).map(askOf).filter(a => !!a)
  const piles = (['word', 'sum', 'letter'] as const).map(k => due.filter(a => a.kind === k)), out: Ask[] = []
  while (out.length < count && piles.some(p => p.length)) for (const p of piles) if (out.length < count && p.length) out.push(p.shift()!)
  return out
}
const GAMES = ['bingo', 'bridge', 'candles', 'envelopes']
/** Three stops. `next` is the letter that waits now, `letters` all of them. */
export function journeyOf(p: Progress, today: string, next: string | undefined, letters: string[]): Stop[] {
  const n = journeys(p), stall = nextStall(p), unread = BOOKS.filter(b => !p.more.includes(bookKey(b.id)))
  const warm: Stop = warmUp(p.items, today).length >= 3 ? { kind: 'warm' } : { kind: 'game', id: GAMES[n % 4] }
  // Every third journey goes to the market, and so does every one after the letters are finished.
  const letter = next ?? letters.find(l => !starsOf(p, l).length), fresh: Stop = stall && (n % 3 === 2 || !letter) ? { kind: 'stall', id: stall } : letter ? { kind: 'place', id: letter } : { kind: 'game', id: GAMES[(n + 1) % 4] }
  return [warm, fresh, { kind: 'book', id: (unread[0] ?? BOOKS[n % BOOKS.length]).id }]
}
