import { smooth, unlike, type Pt } from './strokes'

/** How each digit is written: strokes in order, from start to end, in a 100 by 100 box (y down). */
const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, n = 9): Pt[] =>
  Array.from({ length: n }, (_, i) => { const a = (from + (to - from) * i / (n - 1)) * Math.PI / 180; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] })
export const DIGITS: Record<string, Pt[][]> = {
  0: [arc(50, 50, 24, 36, -90, -450, 17)],
  1: [[[36, 28], [54, 14], [54, 86]]],
  2: [[...arc(50, 34, 22, 20, -170, 30, 9), [62, 52], [28, 86], [76, 86]]],
  3: [[...arc(48, 32, 20, 18, -150, 80, 9), ...arc(48, 67, 23, 19, -80, 150, 9)]],
  4: [[[56, 14], [24, 62], [80, 62]], [[62, 40], [62, 88]]],
  5: [[[34, 16], [31, 46], ...arc(49, 62, 24, 23, -110, 140, 9)], [[34, 16], [72, 16]]],
  6: [[[64, 14], [42, 34], [29, 58], ...arc(50, 65, 22, 21, 180, -180, 13)]],
  7: [[[26, 16], [74, 16], [44, 86]]],
  8: [[[68, 24], ...arc(50, 32, 19, 17, -50, -200, 7), [50, 49], [69, 62], ...arc(50, 68, 21, 18, 10, 190, 8), [36, 57], [50, 48], [66, 38], [68, 24]]],
  9: [[...arc(48, 35, 21, 21, -10, -350, 13), [69, 32], [67, 60], [56, 88]]],
}
/** Other ways that are also used. */
export const DIGITS_ALSO: Record<string, Pt[][][]> = {
  0: [[arc(50, 50, 24, 36, -90, 270, 17)]],
  1: [[[[50, 14], [50, 86]]]],
  4: [[[[34, 14], [28, 54], [80, 54]], [[62, 14], [62, 88]]], [[[56, 14], [24, 62], [80, 62]], [[56, 14], [56, 88]]]],
  5: [[[[72, 16], [34, 16], [31, 46], ...arc(49, 62, 24, 23, -110, 140, 9)]], [[[34, 16], [72, 16]], [[34, 16], [31, 46], ...arc(49, 62, 24, 23, -110, 140, 9)]]],
  7: [[[[26, 16], [74, 16], [44, 86]], [[36, 52], [70, 52]]]],
  8: [[arc(50, 32, 18, 17, 90, 450, 13), arc(50, 68, 21, 18, -90, 270, 13)]],
}

// ---- which digit did she write on an empty page?
const size = (p: Pt[]) => { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) } }
/** Placed in the same box whatever its size, but never stretched wide: a 1 stays thin. */
const fit = (p: Pt[]): Pt[] => { const b = size(p), k = 72 / Math.max(b.h, b.w, 1), wide = Math.min(1.25, Math.max(0.8, 48 / Math.max(b.w * k, 1))), s = b.w * k > 22 ? wide : 1; return p.map(([x, y]) => [50 + (x - b.x - b.w / 2) * k * s, 50 + (y - b.y - b.h / 2) * k]) }
const even = (s: Pt[]): Pt[] => { const out: Pt[] = [s[0]]; for (const p of s) { const q = out[out.length - 1], d = Math.hypot(p[0] - q[0], p[1] - q[1]), n = Math.floor(d / 2); for (let i = 1; i <= n; i++) out.push([q[0] + (p[0] - q[0]) * i / n, q[1] + (p[1] - q[1]) * i / n]) } return out }
const length = (p: Pt[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0)
let models: { digit: number; shape: Pt[] }[] | null = null
const all = () => models ??= Object.keys(DIGITS).flatMap(d => [DIGITS[d], ...DIGITS_ALSO[d] ?? []].map(way => ({ digit: Number(d), shape: fit(way.flatMap(smooth)) })))
/** The digit that her lines look like. `sure` is false when another digit is almost as near, or nothing is near. Null: only a dot or nothing. */
export function readDigit(lines: Pt[][]): { digit: number; sure: boolean } | null {
  const ink = lines.filter(l => l.length > 1).map(even).flat(); if (ink.length < 8) return null
  const b = size(ink); if (Math.max(b.w, b.h) < 14) return null
  const mine = fit(ink), best = new Map<number, number>(); let long = 0
  for (const m of all()) { const d = unlike(mine, m.shape); if (d < Math.min(Infinity, ...best.values())) long = length(m.shape); if (d < (best.get(m.digit) ?? Infinity)) best.set(m.digit, d) }
  const [a, c] = [...best].sort((x, y) => x[1] - y[1])
  return { digit: a[0], sure: a[1] < 6.5 && a[1] < c[1] * 0.8 && length(mine) < long * 2.5 /* a scribble is much longer */ }
}
