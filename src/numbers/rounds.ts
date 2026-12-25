import { dueItems, isMastered, type Item } from '../learning/mastery'
import type { Task } from './content'
import { answerOf, belongs, itemOf, mixed, pool, taskOf } from './plan'

/** What the three number games ask. No pictures here, so everything can be tested. */
type Rng = () => number
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)
const between = (a: number, b: number, rng: Rng) => a + Math.floor(rng() * (b - a + 1))

// ---- the path of a hundred
/** From which stone to which. Higher levels begin further along the street. */
export function journey(level: number, rng: Rng = Math.random): { from: number; to: number } {
  if (level === 1) return { from: 1, to: 20 }
  if (level === 2) { const from = between(2, 6, rng) * 10; return { from, to: from + 20 } }
  return { from: 60, to: 100 }
}
/** The numbers on the wheel. None of them leads past the flag, so no turn is ever wasted. */
export function wheelFor(level: number, left: number): number[] {
  const all = [range(1, 6), range(2, 6), range(5, 10)][level - 1], fits = all.filter(n => n <= left)
  return fits.length > 1 ? fits : range(1, left)
}
/** Where the wheel stops. Close to the flag it often leads right to it. */
export const spin = (wheel: number[], left: number, rng: Rng = Math.random): number => wheel.includes(left) && rng() < 0.5 ? left : wheel[Math.floor(rng() * wheel.length)]

// ---- bingo
const BINGO = [['baskets', 'doves'], ['baskets', 'doves', 'flowers', 'icecream'], ['flowers', 'icecream', 'train']]
/** Eight exercises with eight different answers, adding and taking away in turns. */
export function bingoTasks(level: number, rng: Rng = Math.random): Task[] {
  const from = BINGO[level - 1].map(s => mixed(pool(s, Math.max(2, level)), rng)), out: Task[] = []
  for (let n = 0; out.length < 8 && n < 200; n++) {
    const xs = from[n % from.length], kind = out.length % 2 ? 'sub' : 'add', i = xs.findIndex(t => t.b > 0 && !out.some(o => answerOf(o) === answerOf(t)) && (n > 40 || from.length < 3 || xs[0].kind !== xs.at(-1)!.kind ? t.kind === kind || n > 40 : true))
    if (i >= 0) out.push(...xs.splice(i, 1))
  }
  return mixed(out, rng)
}

// ---- the two envelopes
const NEW = [['baskets', 'doves'], ['baskets', 'doves', 'flowers', 'icecream'], ['flowers', 'icecream', 'train']]
const isSum = (i: Item) => { const t = taskOf(i.id); return !!t && (t.kind === 'add' || t.kind === 'sub') }
/** Missed exercises first, then those whose day has come, and always some new ones. Only what belongs to her level comes: the rest waits until she is there again. */
export function envelopeTasks(items: Record<string, Item>, level: number, today: string, rng: Rng = Math.random, count = 5): Task[] {
  const stalls = NEW[level - 1], due = dueItems(Object.values(items).filter(i => isSum(i) && stalls.some(s => belongs(taskOf(i.id)!, s, level))), today).slice(0, count - 2).map(i => taskOf(i.id)!), out = [...due]
  const fresh = stalls.map(s => mixed(pool(s, level).filter(t => t.a && t.b && answerOf(t) && !items[itemOf(t)]), rng)), rest = stalls.flatMap(s => pool(s, level))
  for (let n = 0; out.length < count && n < 40; n++) { const t = fresh[n % fresh.length].pop(); if (t) out.push(t) }
  for (const t of mixed(rest, rng)) if (out.length < count && !out.some(o => itemOf(o) === itemOf(t))) out.push(t)
  return out
}
/** How many exercises are in each envelope. */
export function sorted(items: Record<string, Item>): { practise: number; mastered: number } { const all = Object.values(items).filter(isSum), mastered = all.filter(isMastered).length; return { practise: all.length - mastered, mastered } }
