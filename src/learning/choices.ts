import { LETTERS } from '../content/letters'

export interface Question {
  target: string; known: string[]; count: number; kind: 'sound' | 'shape'
  /** letters she reads reliably */ solid: string[]
  rng?: () => number
}
function shuffle<T>(xs: T[], rng: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** The target plus wrong answers that are fair to a beginner. */
export function pickChoices({ target, known, count, kind, solid, rng = Math.random }: Question): string[] {
  const by = new Map(LETTERS.map(l => [l.id, l]))
  const t = by.get(target)!
  const bothSolid = (x: string) => solid.includes(target) && solid.includes(x)
  // Letters she knows come first. When too few of them are fair, others join in, so there is always something to choose from.
  const fair = (from: string[]) => shuffle(from.filter(x => x !== target && by.has(x) && (!t.looksLike.includes(x) || bothSolid(x))), rng).sort((a, b) => Number(t.looksLike.includes(b)) - Number(t.looksLike.includes(a)))
  const out = [target]
  for (const x of [...fair(known), ...fair(LETTERS.map(l => l.id).filter(x => !known.includes(x)))]) {
    if (out.length >= count) break
    if (kind === 'sound' && out.some(o => by.get(o)!.soundsLike.includes(x))) continue
    out.push(x)
  }
  return shuffle(out, rng)
}
