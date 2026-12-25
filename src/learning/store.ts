import type { Item } from './mastery'

export interface Progress { v: 1; /** letters whose place has its colour back */ done: string[]; items: Record<string, Item>; /** finished vowel marks (m_...) and handwritten letters (k...) */ more: string[]; /** words shown lately, newest last */ recent: string[]; /** her level, 1 to 4 */ level: number }
type Store = Pick<Storage, 'getItem' | 'setItem'>
const KEY = 'letters-game'
export const emptyProgress = (): Progress => ({ v: 1, done: [], items: {}, more: [], recent: [], level: 1 })

const isItem = (x: any): x is Item =>
  !!x && typeof x.id === 'string' && Number.isFinite(x.days) && typeof x.last === 'string' && typeof x.due === 'string'

export function loadProgress(store: Store): Progress {
  try {
    const p = JSON.parse(store.getItem(KEY) ?? 'null')
    const ok = p?.v === 1 && Array.isArray(p.done) && p.done.every((d: unknown) => typeof d === 'string') &&
      p.items && typeof p.items === 'object' && Object.values(p.items).every(isItem)
    const list = (x: unknown): string[] => Array.isArray(x) ? x.filter(d => typeof d === 'string') : [] // added later: old saves lack them
    return ok ? { ...p, more: list(p.more), recent: list(p.recent), level: [1, 2, 3, 4].includes(p.level) ? p.level : p.done.length ? 2 : 1 } : emptyProgress()
  } catch { return emptyProgress() }
}
export function saveProgress(p: Progress, store: Store): boolean {
  try { store.setItem(KEY, JSON.stringify(p)); return true } catch { return false }
}
