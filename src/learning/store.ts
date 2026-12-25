import type { Item } from './mastery'

export interface Progress { v: 1; /** letters whose place has its colour back */ done: string[]; items: Record<string, Item>; /** finished vowel marks (m_...), handwritten letters (k...), levels (2ב) and letters met inside words (u...) */ more: string[]; /** words shown lately, newest last */ recent: string[]; /** her level, 1 to 4 */ level: number; /** changes when a parent starts over, so another open tab cannot bring the old progress back */ since: number }
type Store = Pick<Storage, 'getItem' | 'setItem'>
export const KEY = 'letters-game'
export const emptyProgress = (since = 0): Progress => ({ v: 1, done: [], items: {}, more: [], recent: [], level: 1, since })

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
    // A letter finished before there were levels: it was a level 2 lesson. Written down once, so a later level never hides it.
    for (const d of p.done) if (![1, 2, 3, 4].some(n => more.includes(`${n}${d}`))) more.push(`2${d}`)
    return { ...p, more, recent: list(p.recent), level: [1, 2, 3, 4].includes(p.level) ? p.level : p.done.length ? 2 : 1, since: Number.isFinite(p.since) ? p.since : 0 }
  } catch { return null }
}
export function loadProgress(store: Store): Progress { try { return readProgress(store.getItem(KEY)) ?? emptyProgress() } catch { return emptyProgress() } }
export function saveProgress(p: Progress, store: Store): boolean {
  try { store.setItem(KEY, JSON.stringify(p)); return true } catch { return false }
}

/** Keeps one open game and the stored progress together when the game is open twice. */
export class Keeper {
  private base: string
  constructor(readonly mine: Progress, private store: Store) { this.base = JSON.stringify(mine) }
  /** Takes in what another tab stored. False: that tab started over, and what is here is no longer valid. */
  sync(): boolean {
    const theirs = this.stored(); if (!theirs) return true
    const { mine } = this; if (theirs.since !== mine.since) return false
    const base = JSON.parse(this.base) as Progress, same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
    for (const k of ['done', 'more'] as const) for (const x of theirs[k]) if (!mine[k].includes(x)) mine[k].push(x)
    for (const [id, i] of Object.entries(theirs.items)) if (!mine.items[id] || same(mine.items[id], base.items[id])) mine.items[id] = i
    if (mine.level === base.level) mine.level = theirs.level
    if (same(mine.recent, base.recent)) mine.recent = theirs.recent
    this.base = JSON.stringify(mine); return true
  }
  /** 'old' means nothing was written, because a parent started over in another tab. */
  save(): 'ok' | 'failed' | 'old' { if (!this.sync()) return 'old'; if (!saveProgress(this.mine, this.store)) return 'failed'; this.base = JSON.stringify(this.mine); return 'ok' }
  private stored(): Progress | null { try { return readProgress(this.store.getItem(KEY)) } catch { return null } }
}
