export interface Item { id: string; /** separate days answered correctly since the last miss */ days: number; last: string; due: string; /** when the last mistake was made that this count knows of */ miss?: number }
const GAPS = [1, 2, 4, 8, 16]

export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10)

export const newItem = (id: string): Item => ({ id, days: 0, last: '', due: '' })
export const isMastered = (i: Item): boolean => i.days >= 2

export function answer(i: Item, correct: boolean, today: string): Item {
  if (!correct) return { ...i, days: 0, last: '', due: today }
  if (i.last === today) return i
  return { ...i, days: i.days + 1, last: today, due: addDays(today, GAPS[Math.min(i.days, GAPS.length - 1)]) }
}
export const dueItems = (items: Item[], today: string): Item[] =>
  items.filter(i => i.due <= today).sort((a, b) => a.due.localeCompare(b.due))
