import type { Item } from './mastery'

export interface Progress { v: 1; /** letters whose place has its colour back */ done: string[]; items: Record<string, Item>; /** finished vowel marks (m_...), handwritten letters (k...), levels (2ב), stalls in the world of numbers (n1_apples) and letters met inside words (u...) */ more: string[]; /** words shown lately, newest last */ recent: string[]; /** her level, 1 to 4 */ level: number; /** her level in the world of numbers, 1 to 3 */ numbers: number; /** changes when a parent starts over, so another open tab cannot bring the old progress back */ since: number }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>
export const KEY = 'letters-game'
export const emptyProgress = (since = 0): Progress => ({ v: 1, done: [], items: {}, more: [], recent: [], level: 1, numbers: 1, since })

const isItem = (x: any): x is Item =>
  !!x && typeof x.id === 'string' && Number.isFinite(x.days) && typeof x.last === 'string' && typeof x.due === 'string'

export function readProgress(text: string | null): Progress | null {
  try {
    const p = JSON.parse(text ?? 'null')
    const ok = p?.v === 1 && Array.isArray(p.done) && p.done.every((d: unknown) => typeof d === 'string') &&
      p.items && typeof p.items === 'object' && Object.values(p.items).every(isItem)
    if (!ok) return null
    const list = (x: unknown): string[] => Array.isArray(x) ? x.filter(d => typeof d === 'string') : [] // added later: old saves lack them
    const more = list(p.more)
    // Bingo and the bridge used to count under the letter itself, which now means a whole lesson: kept, under the name of the games.
    const items = { ...p.items }
    for (const [id, i] of Object.entries(items) as [string, Item][]) if (id.length === 1 && i.days > 0 && !p.done.includes(id)) { delete items[id]; items[`game_${id}`] ??= { ...i, id: `game_${id}` } }
    // A letter finished before there were levels: it was a level 2 lesson. Written down once, so a later level never hides it.
    for (const d of p.done) if (![1, 2, 3, 4].some(n => more.includes(`${n}${d}`))) more.push(`2${d}`)
    return { ...p, items, more, recent: list(p.recent), level: [1, 2, 3, 4].includes(p.level) ? p.level : p.done.length ? 2 : 1, numbers: [1, 2, 3].includes(p.numbers) ? p.numbers : 1, since: Number.isFinite(p.since) ? p.since : 0 }
  } catch { return null }
}
/* How it is kept. The key above holds the whole progress as it was when she started over (or when an older version of the game
 * last wrote it). Everything learned since has a key of its own, such as "letters-game:0:d:ב": the number is `since`, so what
 * belongs to before a new start is never counted. Two open tabs therefore never write over each other, not even in the same instant. */
const PARTS = `${KEY}:`
export const isProgressKey = (key: string): boolean => key === KEY || key.startsWith(PARTS)
const readItem = (text: string | null): Item | null => { try { const i = JSON.parse(text ?? 'null'); return isItem(i) ? i : null } catch { return null } }
const keysOf = (store: Store): string[] => Array.from({ length: store.length }, (_, i) => store.key(i) ?? '').filter(k => k.startsWith(PARTS))

/* A mistake is also written under a name of its own ("letters-game:0:x:ב", the moment it was made). Two tabs may write the same item in the
 * same instant, and then the later one wins; the mark shows that its success was counted without knowing of the mistake. */
const recall = (i: Item, at: number): Item => at > (i.miss ?? 0) ? { ...i, days: 0, last: '', due: i.last && i.last < i.due ? i.last : i.due, miss: at } : i

/** What is stored now; null when nothing is. */
function stored(store: Store): Progress | null {
  const whole = readProgress(store.getItem(KEY)), p = whole ?? emptyProgress(), mine = `${PARTS}${p.since}:`, missed = new Map<string, number>(); let any = !!whole
  for (const key of keysOf(store)) if (key.startsWith(mine)) {
    const name = key.slice(mine.length), text = store.getItem(key), kind = name.slice(0, 2), id = name.slice(2); any = true
    if (kind === 'd:' && !p.done.includes(id)) p.done.push(id)
    else if (kind === 'm:' && !p.more.includes(id)) p.more.push(id)
    else if (kind === 'i:') { const i = readItem(text); if (i) p.items[id] = i }
    else if (kind === 'x:' && Number.isFinite(Number(text))) missed.set(id, Number(text))
    else if (name === 'level' && [1, 2, 3, 4].includes(Number(text))) p.level = Number(text)
    else if (name === 'numbers' && [1, 2, 3].includes(Number(text))) p.numbers = Number(text)
    else if (name === 'recent') p.recent = (text ?? '').split(' ').filter(Boolean)
  }
  for (const [id, at] of missed) if (p.items[id]) p.items[id] = recall(p.items[id], at)
  return any ? p : null
}
export function loadProgress(store: Store): Progress { try { return stored(store) ?? emptyProgress() } catch { return emptyProgress() } }
/** Writes a whole progress in one piece: for starting over. */
export function saveProgress(p: Progress, store: Store): boolean {
  try { store.setItem(KEY, JSON.stringify(p)); return true } catch { return false }
}
/** Everything from the beginning. A tab that is still open cannot bring the old progress back. */
export function startOver(store: Store, now = Date.now()): boolean {
  let since = now
  try { since = Math.max(now, (readProgress(store.getItem(KEY))?.since ?? 0) + 1) } catch { /* it is replaced anyway */ }
  if (!saveProgress(emptyProgress(since), store)) return false
  try { for (const k of keysOf(store)) if (Number(k.slice(PARTS.length).split(':')[0]) < since) store.removeItem(k) } catch { /* leftovers are never read */ }
  return true
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x))
/** Keeps one open game and the stored progress together when the game is open twice. */
export class Keeper {
  /** what was in the store when it was last read or written; whatever differs from it was learned here */
  private base: Progress
  constructor(readonly mine: Progress, private store: Store) { this.base = copy(mine) }
  /** Takes in what another tab stored. False: that tab started over, and what is here is no longer valid. */
  sync(): boolean { try { return this.take(stored(this.store)) } catch { return true } }
  private take(theirs: Progress | null): boolean {
    const { mine, base } = this; if (!theirs) return true
    if (theirs.since !== mine.since) return false
    for (const k of ['done', 'more'] as const) for (const x of theirs[k]) if (!mine[k].includes(x)) mine[k].push(x)
    for (const [id, i] of Object.entries(theirs.items)) {
      const here = mine.items[id]
      if (!here || same(here, base.items[id])) mine.items[id] = i
      else if (!same(i, base.items[id]) && i.days < here.days) mine.items[id] = i // practised in both tabs: a mistake is not forgotten
    }
    for (const k of ['level', 'numbers'] as const) if (mine[k] === base[k]) mine[k] = theirs[k]
    if (same(mine.recent, base.recent)) mine.recent = theirs.recent
    this.base = copy(theirs); return true
  }
  /** Writes only what is not in the store yet. 'old' means nothing was written, because a parent started over in another tab. */
  save(): 'ok' | 'failed' | 'old' {
    try {
      const now = stored(this.store); if (!this.take(now)) return 'old'
      const { mine, store } = this, at = `${PARTS}${mine.since}:`, had = now ?? emptyProgress()
      for (const x of mine.more) if (!had.more.includes(x)) store.setItem(`${at}m:${x}`, '1')
      for (const x of mine.done) if (!had.done.includes(x)) store.setItem(`${at}d:${x}`, '1')
      for (const [id, i] of Object.entries(mine.items)) if (!same(i, had.items[id])) {
        if (i.miss && i.miss !== had.items[id]?.miss) store.setItem(`${at}x:${id}`, String(i.miss))
        store.setItem(`${at}i:${id}`, JSON.stringify(i))
      }
      for (const k of ['level', 'numbers'] as const) if (mine[k] !== had[k]) store.setItem(`${at}${k}`, String(mine[k]))
      if (!same(mine.recent, had.recent)) store.setItem(`${at}recent`, mine.recent.join(' '))
      this.base = copy(mine); return 'ok'
    } catch { return 'failed' } // what was learned stays here and is written the next time
  }
}
