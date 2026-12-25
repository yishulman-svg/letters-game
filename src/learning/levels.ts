import type { Progress } from './store'

/** Each level asks for more than the one before. Every letter is open in every level. */
export const LEVELS = [
  { id: 1, name: 'צְלִילִים', words: 1, extra: 1 },
  { id: 2, name: 'מִלִּים קְצָרוֹת', words: 2, extra: 1 },
  { id: 3, name: 'מִלִּים אֲרֻכּוֹת', words: 3, extra: 2 },
  { id: 4, name: 'כְּתָב', words: 2, extra: 0 },
] as const
export const MAX_LEVEL = LEVELS.length
/** Finished levels are kept in `more` as "2ב". */
export const levelKey = (level: number, letter: string) => `${level}${letter}`
/** The levels she finished with this letter. A letter finished before there were levels counts as level 2. */
export const starsOf = (p: Progress, letter: string): number[] =>
  LEVELS.map(l => l.id as number).filter(n => p.more.includes(levelKey(n, letter)) || (n === 2 && p.done.includes(letter) && !LEVELS.some(l => p.more.includes(levelKey(l.id, letter)))))
const ENOUGH = 5
/** After five letters in her level, the next level is offered. It is only an idea: she decides. */
export function suggested(p: Progress, letters: string[]): number | null {
  if (p.level >= MAX_LEVEL) return null
  const count = (n: number) => letters.filter(l => starsOf(p, l).includes(n)).length
  return count(p.level) >= ENOUGH && !count(p.level + 1) ? p.level + 1 : null
}
/** One gift for every three coloured places, and one for the last. Always the same order, so she can look forward to it. */
export const GIFTS = ['barad', 'kartiv', 'kadur', 'parpar', 'tof', 'dov', 'balon', 'keter']
export const giftsFor = (places: number, all = 23): number => places >= all ? GIFTS.length : Math.min(GIFTS.length - 1, Math.floor(places / 3))
