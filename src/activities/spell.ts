import { even, fit } from './digits'
import { alsoOf, smooth, STROKES, strokesOf, unlike, type Pt } from './strokes'
import { SCRIPT } from './script'

/** Reading letters written on an empty page, where nobody knows what is right. It only suggests: she looks at the result and can change it. */
const LAST = 'ךםןףץ', NOT_LAST = 'כמנפצ'
interface Shape { letter: string; at: Pt[]; fitted: Pt[] }
const kept = new Map<string, Shape[]>()
const shapes = (id: string): Shape[] => kept.get(id) ?? kept.set(id, [strokesOf(id), ...(id === 'ש' ? alsoOf(id).slice(1, 2) : [])].map(w => { const at = w.flatMap(smooth); return { letter: id.at(-1)!, at, fitted: fit(at) } })).get(id)!
/** Letters that differ only in one small thing: that thing decides between them, when both are likely. */
function closer(order: [string, number][], lines: Pt[][], last: boolean): string[] {
  const out = order.map(o => o[0]), d = new Map(order), near = (a: string, b: string, by: number) => Math.abs((d.get(a) ?? 99) - (d.get(b) ?? 99)) < by && out.slice(0, 2).some(x => x === a || x === b)
  const first = (a: string, b: string) => { const i = out.indexOf(a), j = out.indexOf(b); if (i > j) { out.splice(i, 1); out.splice(j, 0, a) } }
  const ys = lines.flat().map(p => p[1]), top = Math.min(...ys), low = Math.max(...ys), tall = low - top || 1
  // the leg of ה does not touch the roof; the leg of ח does
  if (near('ה', 'ח', 4) && lines.length > 1) { const mean = (l: Pt[]) => l.reduce((s, p) => s + p[0], 0) / l.length, legs = lines.filter(l => Math.max(...l.map(p => p[1])) - Math.min(...l.map(p => p[1])) > tall * 0.35), leg = legs.sort((a, b) => mean(a) - mean(b))[0]; if (leg && legs.length > 1 || leg && lines.length === 2) { const gap = (Math.min(...leg.map(p => p[1])) - top) / tall; if (gap > 0.17) first('ה', 'ח'); else first('ח', 'ה') } }
  if (last) { // at the end of a word: what goes below the line is a final letter, and ם is far more common than ס
    if (near('ו', 'ן', 5)) { if (low > 87) first('ן', 'ו'); else first('ו', 'ן') }
    if (near('ר', 'ך', 5)) { if (low > 87) first('ך', 'ר'); else first('ר', 'ך') }
    if (near('ס', 'ם', 2)) first('ם', 'ס')
  }
  return out
}
/** The letters most like the drawing, best first. `last`: it ends the word, where some letters have another shape. `script`: she may be writing in handwriting. */
export function guess(lines: Pt[][], last: boolean, script = false, count = 4): string[] {
  const ink = lines.filter(l => l.length > 1).map(even).flat(); if (!ink.length) return []
  const fitted = fit(ink), fair = (l: string) => last ? !NOT_LAST.includes(l) : !LAST.includes(l), found = new Map<string, number>()
  for (const id of [...Object.keys(STROKES), ...(script ? Object.keys(SCRIPT).map(l => `k${l}`) : [])]) if (fair(id.at(-1)!)) for (const s of shapes(id)) {
    const d = 0.2 * unlike(ink, s.at) + 0.8 * unlike(fitted, s.fitted); if (d < (found.get(s.letter) ?? Infinity)) found.set(s.letter, d)
  }
  return closer([...found].sort((a, b) => a[1] - b[1]), lines, last).slice(0, count)
}
/** A whole word. An empty page between letters is a space, and the letter before it ends a word as well. */
export const guessWord = (ink: Pt[][][], script = false): string[][] => ink.map((l, i) => l.length ? guess(l, i === ink.length - 1 || !ink[i + 1].length, script) : [' '])
