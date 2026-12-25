import type { Item } from './mastery'

export interface Progress { v: 1; /** letters whose place has its colour back */ done: string[]; items: Record<string, Item> }
type Store = Pick<Storage, 'getItem' | 'setItem'>
const KEY = 'letters-game'
export const emptyProgress = (): Progress => ({ v: 1, done: [], items: {} })

const isItem = (x: any): x is Item =>
  !!x && typeof x.id === 'string' && Number.isFinite(x.days) && typeof x.last === 'string' && typeof x.due === 'string'

export function loadProgress(store: Store): Progress {
  try {
    const p = JSON.parse(store.getItem(KEY) ?? 'null')
    const ok = p?.v === 1 && Array.isArray(p.done) && p.done.every((d: unknown) => typeof d === 'string') &&
      p.items && typeof p.items === 'object' && Object.values(p.items).every(isItem)
    return ok ? p : emptyProgress()
  } catch { return emptyProgress() }
}
export function saveProgress(p: Progress, store: Store): boolean {
  try { store.setItem(KEY, JSON.stringify(p)); return true } catch { return false }
}
