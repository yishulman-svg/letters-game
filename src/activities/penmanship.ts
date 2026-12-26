import { DIGITS, DIGITS_ALSO, even, fit, opening } from './digits'
import { alsoOf, covers, likest, smooth, strokesOf, unlike, wrongShape, type Pt } from './strokes'

/** What can still be better in a digit that was read: it faces the other way, a line was drawn from its end to its start, or the shape is hard to recognise. */
export type Note = 'turn' | 'way' | 'shape'
export interface Reading { digit: number; /** false: ask her to write it again */ sure: boolean; note: Note | null }
/** What a reader of digits says about one drawing. `near`: the real drawings most like it, nearest first. */
export interface Look { digit: number; confidence: number; near: { digit: number; distance: number }[] }

const N = 36
/** N points at even distances along all the lines, one line after another. */
const along = (lines: Pt[][]): Pt[] => { const all = lines.map(even).flat(); return Array.from({ length: N }, (_, i) => all[Math.round((all.length - 1) * i / (N - 1))]) }
/** How far two paths are from each other when both are followed from start to end. Each may go faster or slower for a while. */
function apart(a: Pt[], b: Pt[]): number {
  let row = new Array<number>(N).fill(Infinity)
  for (let i = 0; i < N; i++) { const next = new Array<number>(N); for (let j = 0; j < N; j++) next[j] = Math.hypot(a[i][0] - b[j][0], a[i][1] - b[j][1]) + (i || j ? Math.min(row[j], j ? next[j - 1] : Infinity, j ? row[j - 1] : Infinity) : 0); row = next }
  return row[N - 1] / N
}
const orders = <T>(xs: T[]): T[][] => xs.length < 2 ? [xs] : xs.flatMap((x, i) => orders([...xs.slice(0, i), ...xs.slice(i + 1)]).map(r => [x, ...r]))
const ways = new Map<string, Pt[][]>()
/** `id`: a letter, a handwritten letter with a k, or a digit with a d. */
const waysOf = (id: string) => ways.get(id) ?? ways.set(id, [strokesOf(id), ...alsoOf(id)].map(w => along(fitAll(w.map(smooth))))).get(id)!
const fitAll = (lines: Pt[][]): Pt[][] => { const all = fit(lines.flat()); let i = 0; return lines.map(l => all.slice(i, i += l.length)) }
const real = (lines: Pt[][]) => { const long = lines.map(l => l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0)), most = Math.max(...long); return lines.filter((_, i) => long[i] > most * 0.12) }
/** How well the path fits the ways that are taught: as it was drawn, and with some of its lines the other way round. The order of the lines does not matter. */
export function path(lines: Pt[][], id: string): { forward: number; back: number } {
  const ink = fitAll(real(lines)); if (!ink.length || ink.length > 3) return { forward: 0, back: 0 }
  // A bar that lies flat may be drawn from either side.
  const flat = ink.map(l => { const [p, q] = [l[0], l[l.length - 1]]; return Math.abs(p[1] - q[1]) < Math.abs(p[0] - q[0]) * 0.7 && Math.max(...l.map(r => r[1])) - Math.min(...l.map(r => r[1])) < Math.abs(p[0] - q[0]) }); let forward = Infinity, back = Infinity
  for (let turned = 0; turned < 1 << ink.length; turned++) for (const o of orders(ink.map((l, i) => turned >> i & 1 ? [...l].reverse() : l))) { const p = along(o), d = Math.min(...waysOf(id).map(w => apart(p, w))); if (ink.some((_, i) => turned >> i & 1 && !flat[i])) back = Math.min(back, d); else forward = Math.min(forward, d) }
  return { forward, back }
}
/** How far the drawing is from the neat digit, wherever and however large it was written. */
export const neat = (lines: Pt[][], digit: number) => { const ink = fit(lines.map(even).flat()); return Math.min(...[DIGITS[digit], ...DIGITS_ALSO[digit] ?? []].map(w => unlike(ink, fit(w.flatMap(smooth))))) }
export const mirrored = (lines: Pt[][]) => lines.map(l => l.map(([x, y]): Pt => [100 - x, y]))
/** A line that was clearly drawn from its end to its start. Some shapes close on themselves, so any beginning is good. */
export const backwards = (lines: Pt[][], id: string) => { if (['d0', 'd8', 'ס', 'ם', 'kס'].includes(id)) return false; const p = path(lines, id); return p.forward > 9 && p.back < p.forward * 0.65 }
/** A round part that stays wide open. */
const gaping = (lines: Pt[][], digit: number) => {
  if (digit !== 0 && digit !== 8) return false
  const p = fit(lines.map(even).flat()); if (digit === 0) return opening(p, 50, 50) > 62
  const half = (up: boolean) => { const q = p.filter(r => up ? r[1] <= 52 : r[1] >= 48), xs = q.map(r => r[0]), ys = q.map(r => r[1]); return opening(q, (Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2) }
  return Math.max(half(true), half(false)) > 118
}
/** For each digit, how far from the neat one three quarters of real drawings stay. A nearer drawing is never called unclear. */
const ROUGH = [4.5, 7.5, 7, 6.2, 5.5, 7, 7.5, 5.2, 6.5, 9]
const wide = (lines: Pt[][]) => { const xs = lines.flat().map(p => p[0]), ys = lines.flat().map(p => p[1]); return Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) }
/**
 * What she wrote, when it is known what would be right. An exercise is not about handwriting: a drawing that may well be the right digit
 * counts as that digit, also when it faces the other way, and only the note says that it can be written better.
 * Numbers here were set on 1372 real drawings, see tests/penmanship.test.ts.
 */
export function judge(lines: Pt[][], expected: number, look: (lines: Pt[][]) => Look | null): Reading | null {
  const ink = lines.filter(l => l.length > 1); if (!ink.length || wide(ink) < 14) return null
  const a = look(ink); if (!a || !a.near.length) return null
  const best = a.near[0].distance, mine = a.near.find(n => n.digit === expected), is = a.digit === expected || (!!mine && mine.distance < best * 1.12)
  if (expected !== 0 && expected !== 8 && (!is || best > 0.45)) {
    const b = look(mirrored(ink)), there = b?.near[0]?.distance ?? Infinity
    if (b && b.digit === expected && b.confidence > 0.6 && there < Math.min(0.88, best * (is ? 0.72 : 0.97))) return { digit: expected, sure: true, note: 'turn' }
  }
  if (is) {
    const far = neat(ink, expected) / ROUGH[expected], poor = a.digit !== expected || gaping(ink, expected) || (far > 1 && (a.confidence < 0.6 || best > 0.85)) || (far > 1.45 && best > 0.65)
    return { digit: expected, sure: a.digit === expected ? a.confidence > 0.2 : best < 1, note: backwards(ink, `d${expected}`) ? 'way' : poor ? 'shape' : null }
  }
  return { digit: a.digit, sure: a.confidence > 0.7 && best < 0.9, note: null }
}
/** How far nine tenths of the lines stay from the neat letter, both ways, once one lies on the other. Where on the page she wrote does not matter. */
const astray = (ink: Pt[], model: Pt[]) => {
  const mid = (p: Pt[], i: 0 | 1) => { const v = p.map(q => q[i]); return (Math.min(...v) + Math.max(...v)) / 2 }, dx = mid(model, 0) - mid(ink, 0), dy = mid(model, 1) - mid(ink, 1), on = ink.map(([x, y]): Pt => [x + dx, y + dy])
  const far = (some: Pt[], all: Pt[]) => some.map(p => Math.min(...all.map(q => Math.hypot(p[0] - q[0], p[1] - q[1])))).sort((x, y) => x - y)[Math.floor(some.length * 0.9)]
  return Math.max(far(on, model), far(model, on))
}
/** A letter that strays further is right, and can be clearer. One in a hundred ordinary unsteady letters does. */
const ASTRAY = 7.5
const long = (lines: Pt[][]) => lines.reduce((t, l) => t + l.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0), 0)
/**
 * A letter written over the grey one in her own way: other lines, another order, a rest in the middle. It is right when it lies on the
 * letter, is about as long, and looks like it more than like any other letter.
 */
export function readLetter(id: string, lines: Pt[][]): false | { note: Note | null } {
  const ink = lines.filter(l => l.length > 1), model = strokesOf(id).map(smooth); if (!ink.length) return false
  const much = long(ink) / long(model), points = ink.map(even).flat()
  if (much > 1.45 || much < 0.6 || !covers(points, model.flat()) || wrongShape(id, points) || likest(id, points) !== id) return false
  return { note: backwards(ink, id) ? 'way' : astray(points, model.flat()) > ASTRAY ? 'shape' : null }
}
