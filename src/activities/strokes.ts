/** How each printed letter is written: strokes in order, each from its start to its end, in a 100 by 100 box (y down). */
import { DIGITS, DIGITS_ALSO } from './digits'
import { SCRIPT } from './script'
export type Pt = [number, number]
export const STROKES: Record<string, Pt[][]> = {
  ב: [[[22, 20], [60, 20], [72, 32], [72, 80]], [[16, 80], [84, 80]]],
  א: [[[24, 18], [77, 82]], [[74, 18], [73, 38], [58, 54]], [[40, 41], [27, 56], [26, 82]]],
  ל: [[[30, 6], [30, 34], [72, 34], [72, 50], [46, 92]]],
  ח: [[[20, 20], [62, 20], [75, 33], [75, 84]], [[29, 20], [29, 84]]],
  נ: [[[42, 20], [65, 20], [65, 80], [34, 80]]],
  ן: [[[42, 12], [57, 12], [57, 96]]],
  ק: [[[20, 14], [62, 14], [75, 28], [54, 66]], [[29, 38], [29, 96]]],
  ש: [[[18, 20], [28, 80], [62, 80], [82, 54], [84, 20]], [[51, 20], [47, 46], [27, 56]]],
  ר: [[[24, 20], [60, 20], [73, 34], [73, 84]]],
  מ: [[[24, 82], [35, 46], [52, 20], [66, 20], [79, 36], [79, 80], [50, 80]], [[24, 20], [35, 46]]],
  ם: [[[20, 20], [64, 20], [77, 33], [77, 80], [29, 80], [29, 22]]],
  ת: [[[20, 20], [62, 20], [76, 33], [76, 84]], [[36, 20], [36, 80], [18, 80]]],
  י: [[[42, 20], [59, 20], [59, 54]]],
  כ: [[[26, 20], [54, 20], [75, 38], [75, 62], [54, 80], [26, 80]]],
  ך: [[[24, 12], [60, 12], [72, 26], [72, 96]]],
  ד: [[[18, 20], [84, 20]], [[68, 20], [68, 84]]],
  ג: [[[40, 20], [57, 20], [59, 48], [71, 84]], [[62, 58], [36, 66], [30, 84]]],
  ע: [[[78, 20], [74, 50], [54, 76], [20, 88]], [[28, 20], [50, 74]]],
  פ: [[[27, 20], [56, 20], [76, 36], [76, 62], [56, 80], [24, 80]], [[27, 20], [27, 50], [48, 50]]],
  ף: [[[27, 12], [58, 12], [73, 28], [73, 96]], [[27, 12], [27, 46], [48, 46]]],
  ו: [[[42, 20], [57, 20], [57, 84]]],
  צ: [[[26, 20], [74, 78], [76, 80], [22, 80]], [[76, 20], [74, 40], [56, 54]]],
  ץ: [[[26, 12], [32, 34], [52, 46], [52, 96]], [[78, 12], [74, 32], [52, 46]]],
  ז: [[[32, 20], [70, 20]], [[54, 20], [49, 50], [52, 84]]],
  ט: [[[50, 28], [66, 20], [79, 34], [79, 62], [62, 80], [40, 80], [24, 60], [24, 20]]],
  ס: [[[20, 20], [62, 20], [79, 38], [77, 60], [54, 82], [32, 64], [29, 24]]],
  ה: [[[20, 20], [62, 20], [75, 33], [75, 84]], [[29, 48], [29, 84]]],
}
/** Other ways that are also taught. They count when she writes on her own, each as a whole: ways are never mixed. */
export const ALSO: Record<string, Pt[][][]> = {
  ב: [[[[22, 20], [60, 20], [72, 32], [72, 80]], [[84, 80], [16, 80]]]],
  ש: [[[[84, 20], [82, 54], [62, 80], [28, 80], [18, 20]], [[51, 20], [47, 46], [27, 56]]],
    ...[[[18, 20], [28, 80], [62, 80], [82, 54], [84, 20]], [[84, 20], [82, 54], [62, 80], [28, 80], [18, 20]]].map((round): Pt[][] => [round as Pt[], [[51, 20], [51, 80]]])],
  מ: [[[[24, 20], [35, 46], [24, 82]], [[35, 46], [52, 20], [66, 20], [79, 36], [79, 80], [50, 80]]]],
  פ: [[[[48, 50], [27, 50], [27, 20], [56, 20], [76, 36], [76, 62], [56, 80], [24, 80]]]],
  ף: [[[[48, 46], [27, 46], [27, 12], [58, 12], [73, 28], [73, 96]]]],
  צ: [[[[26, 20], [74, 78]], [[76, 20], [74, 40], [56, 54]], [[76, 80], [22, 80]]]],
  ץ: [[[[26, 12], [32, 34], [52, 46]], [[78, 12], [74, 32], [52, 46], [52, 96]]]],
  ט: [[[[24, 20], [24, 60], [40, 80], [62, 80], [79, 62], [79, 34], [66, 20], [50, 28]]]],
}
/** Print letters by name; handwritten ones with a k in front, as in 'kא', and digits with a d, as in 'd7'. */
export const strokesOf = (id: string): Pt[][] => id[0] === 'k' ? SCRIPT[id[1]] : id[0] === 'd' ? DIGITS[id[1]] : STROKES[id]
export const alsoOf = (id: string): Pt[][][] => (id[0] === 'd' ? DIGITS_ALSO[id[1]] : ALSO[id]) ?? []
/** The others of its own kind: a digit is never taken for a letter. */
const family = (id: string): [string, string[]] => id[0] === 'k' ? ['k', Object.keys(SCRIPT)] : id[0] === 'd' ? ['d', Object.keys(DIGITS)] : ['', Object.keys(STROKES)]
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Soften the corners, then place points evenly, about 2 units apart. */
export function smooth(stroke: Pt[]): Pt[] {
  let p = stroke
  for (let n = 0; n < 3; n++) {
    const q: Pt[] = [p[0]]
    for (let i = 0; i < p.length - 1; i++) { const r = Math.min(0.25, 5 / (dist(p[i], p[i + 1]) || 1)); if (i) q.push(mix(p[i], p[i + 1], r)); if (i < p.length - 2) q.push(mix(p[i], p[i + 1], 1 - r)) }
    q.push(p[p.length - 1]); p = q
  }
  const total = p.slice(1).reduce((s, x, i) => s + dist(p[i], x), 0), n = Math.max(2, Math.round(total / 2)), out: Pt[] = []
  let seg = 0, before = 0
  for (let i = 0; i <= n; i++) {
    const want = total * i / n
    while (seg < p.length - 2 && before + dist(p[seg], p[seg + 1]) < want) before += dist(p[seg], p[seg + 1]), seg++
    out.push(mix(p[seg], p[seg + 1], Math.min(1, (want - before) / (dist(p[seg], p[seg + 1]) || 1))))
  }
  return out
}

/** How far a finger may be from the line, and how far from the ends of a stroke. */
const NEAR = 9.5, ENDS = 11
/** She put the finger down again where she had lifted it: the same line goes on. */
const SAME = 7
/** Points of a stroke are 2 units apart. She may gain a little more than she drew, because a finger cuts corners. */
const GAIN = 1.3 / 2, LEAST = 0.6
export type Lifted = 'done' | 'part' | 'miss' | null
/** Follows a finger along one way of writing. A stroke counts only after the finger is lifted: it has to start and end in the
 *  right places, pass along the whole line in order, and stay on it. Lifting in the middle loses nothing. Touching without drawing gains nothing. */
class Way {
  stroke = 0
  reached = 0
  /** what she really drew, for every stroke that counted */
  readonly written: Pt[][] = []
  private before = 0
  private ink = 0
  private off = 0
  private on = false
  private last: Pt | null = null
  /** where the finger left the page in the middle of a stroke, or near the end of a finished one */
  private held: Pt | null = null
  /** this touch, and the earlier touches of the same stroke */
  private now: Pt[] = []
  private kept: Pt[] = []
  private drawn = 0
  constructor(readonly strokes: Pt[][]) {}
  get done() { return this.stroke >= this.strokes.length }
  get line() { return this.strokes[this.stroke] }
  private get ends() { return Math.min(ENDS, this.line.length * 0.9) } // a short stroke needs a closer start and end
  /** The last bit of a stroke that already counted, because the finger was lifted just before its end. */
  tail(now: Pt[]): boolean {
    const line = this.strokes[this.stroke - 1]; if (this.reached || !line || !this.held || !now.length || dist(this.held, now[0]) > SAME) return false
    const end = line.slice(-9), gone = now.reduce((s, p, i) => i ? s + dist(p, now[i - 1]) : 0, 0)
    return gone < 26 && now.every(p => end.some(q => dist(p, q) < NEAR * 0.75)) && dist(now[now.length - 1], line[line.length - 1]) <= dist(now[0], line[line.length - 1]) + 1
  }
  lift(cancel = false): Lifted {
    const { last, on, now, before } = this; this.last = null; this.on = false; this.now = []
    if (this.done || !last) return null
    if (!cancel && this.tail(now)) { this.held = last; this.reached = before; this.ink = this.off = 0; return null }
    const ink = this.ink, off = this.off; this.ink = this.off = 0
    const back = (r: Lifted) => { this.reached = before; return r }
    if (cancel) return back(null)
    if (!on) return ink > 6 ? 'miss' : null
    if (off > 5) return back('miss')
    const end = this.line.length - 1, ended = this.reached >= end - 2 && dist(last, this.line[end]) <= this.ends, enough = this.drawn + ink >= LEAST * 2 * end
    if (ended && enough) { this.written.push([...this.kept, ...now]); this.kept = []; this.drawn = 0; this.stroke++; this.reached = 0; this.held = last; return 'done' }
    // Too far past the end is a mistake. Stopping a little before it is only a rest.
    if (!ended && this.reached >= end - 2) { let near = end; for (let i = end; i > Math.max(0, end - 14); i--) if (dist(last, this.line[i]) < dist(last, this.line[near]) - 0.01) near = i; if (near >= end - 1) return back('miss') }
    // Only a real movement along the line moves her on.
    this.reached = Math.min(this.reached, end - 3, before + Math.floor(ink * GAIN))
    if (this.reached <= before) return back(ink > 6 ? 'part' : null)
    this.kept.push(...now); this.drawn += ink; this.held = last; return 'part'
  }
  move(to: Pt) {
    if (this.done) return
    if (!this.last) {
      this.before = this.reached; this.ink = this.off = 0
      const line = this.line, back = Math.max(0, this.reached - 6)
      this.on = dist(to, line[this.reached]) <= ENDS || (this.reached > 0 && line.slice(back, this.reached + 1).some(q => dist(q, to) <= NEAR))
      if (this.reached && this.held && dist(to, this.held) <= SAME) this.on = true
      else if (dist(to, line[0]) <= this.ends && dist(to, line[0]) < dist(to, line[this.reached])) { this.reached = this.before = 0; this.kept = []; this.drawn = 0; this.on = true } // she begins this stroke again
      if (!this.reached && dist(to, line[0]) > this.ends) this.on = false
    }
    const from = this.last ?? to, n = Math.max(1, Math.ceil(dist(from, to) / 2)), step = dist(from, to) / n
    this.last = to
    for (let k = 1; k <= n; k++) { const p = mix(from, to, k / n); this.ink += step; this.now.push(p); if (this.on) this.point(p, step) }
  }
  private point(p: Pt, step: number) {
    const line = this.line
    while (this.reached < line.length - 1 && dist(p, line[this.reached + 1]) < NEAR) this.reached++
    // Only the part she has reached counts, so a shortcut or a line drawn too far is noticed.
    let near = Infinity
    for (let i = Math.max(0, this.reached - 12); i <= Math.min(line.length - 1, this.reached + 1); i++) near = Math.min(near, dist(p, line[i]))
    if (near > NEAR) this.off += step * (near > NEAR * 1.7 ? 3 : 1)
  }
}

// ---- which letter does it look like?
const thin = (p: Pt[], n: number) => p.filter((_, i) => i % n === 0)
/** How different two drawings are, wherever they stand on the page: the typical distance from each to the other after laying one on the other. */
export function unlike(ink: Pt[], shape: Pt[], enough = Infinity): number {
  let dx = 0, dy = 0, off = 0
  for (let round = 0; round < 6; round++) {
    let sx = 0, sy = 0, sum = 0, n = 0
    const pair = (some: Pt[], all: Pt[], ax: number, ay: number, sign: number) => {
      let mx = 0, my = 0, m = 0
      for (const p of some) { let best = Infinity, bx = 0, by = 0; for (const q of all) { const x = q[0] + ax - p[0], y = q[1] + ay - p[1], d = x * x + y * y; if (d < best) { best = d; bx = x; by = y } } mx += bx; my += by; m += best }
      sx += sign * mx / some.length; sy += sign * my / some.length; sum += m / some.length; n++
    }
    pair(thin(ink, 2), shape, -dx, -dy, 1); pair(thin(shape, 2), ink, dx, dy, -1)
    off = Math.sqrt(sum / n); if (round > 1 && off > enough * 2) return off // far from it: no need to look closer
    dx += sx / n; dy += sy / n
  }
  return off
}
/** Her lines lie on the model and leave no part of it empty, give or take a finger. */
export function covers(ink: Pt[], model: Pt[]): boolean {
  const far = (some: Pt[], all: Pt[]) => some.map(p => Math.min(...all.map(q => dist(p, q)))).sort((a, b) => a - b)[Math.floor(some.length * 0.9)]
  return far(thin(ink, 2), model) < 19 && far(thin(model, 2), ink) < 19
}
const SHAPES = new Map<string, Pt[][]>()
/** The whole letter as points, once. The taught ways of one letter all give the same shape, except ש with an upright middle; those of a digit do not (an open 4, a closed 4). */
const shapesOf = (id: string): Pt[][] => SHAPES.get(id) ?? SHAPES.set(id, [strokesOf(id), ...(id[0] === 'd' ? alsoOf(id) : id === 'ש' ? alsoOf(id).slice(1, 2) : [])].map(w => w.flatMap(smooth))).get(id)!
const nearest = (ink: Pt[], id: string, enough?: number) => Math.min(...shapesOf(id).map(s => unlike(ink, s, enough)))
/** The one of its kind that the drawing looks like most. */
export function likest(id: string, ink: Pt[]): string {
  const [k, others] = family(id); let best = nearest(ink, id), out = id
  for (const l of others) if (k + l !== id) { const d = nearest(ink, k + l, best / 2); if (d < best) { best = d; out = k + l } }
  return out
}
/** The path was right but the drawing clearly is another letter: a base that sticks out makes כ into ב, a gap makes ח into ה. */
const CLEARLY = 0.62
export function looksLikeAnother(id: string, ink: Pt[], atMost = Infinity): boolean {
  const [k, others] = family(id), mine = nearest(ink, id)
  return mine > 1.2 && others.some(l => k + l !== id && nearest(ink, k + l, mine) < Math.min(atMost, mine * CLEARLY))
}
/** Printed letters that differ in one thing only: how far down they go, or whether the lower corners are square. Size and place on the page may hide that from a comparison of the whole. */
export function wrongShape(id: string, ink: Pt[]): boolean {
  const xs = ink.map(p => p[0]), ys = ink.map(p => p[1]), top = Math.min(...ys), low = Math.max(...ys)
  if (id === 'ר' || id === 'ו') return low - top > 73 // ך and ן go down below the line
  if (id !== 'ס' && id !== 'ם') return false
  const half = ink.filter(p => p[1] > (top + low) / 2), left = Math.min(...half.map(p => p[0])), right = Math.max(...xs), size = (right - left + low - top) / 100
  const cut = (right + low - Math.max(...half.map(p => p[0] + p[1])) + low - left - Math.max(...half.map(p => p[1] - p[0]))) / size
  return id === 'ס' ? cut < 14 : cut > 30
}
export class Tracer {
  private ways: Way[]
  /** a line drawn after the letter was finished makes it another letter: ר with one more leg is ה */
  private more = 0
  private at: Pt | null = null
  /** lines that were accepted, and those that were not but can still be seen */
  private good: Pt[] = []
  private stray: Pt[] = []
  private now: Pt[] = []
  /** `free`: she writes on her own, so other ways that are taught count as well. */
  constructor(private letter: string, free = true) { this.ways = [strokesOf(letter), ...(free ? alsoOf(letter) : [])].map(w => new Way(w.map(smooth))) }
  /** The way she seems to be using; a finished one before all others. */
  private get best() { const how = (w: Way) => (w.done ? 1e6 : 0) + w.stroke * 1000 + w.reached; return this.ways.reduce((a, b) => how(b) > how(a) ? b : a) }
  get strokes() { return this.best.strokes }
  get stroke() { return this.best.stroke }
  get reached() { return this.best.reached }
  /** Stays true while a line is being added; only lifting the finger decides whether it was one too many. */
  get done() { return this.ways.some(w => w.done) }
  private again() { this.more = 0; this.good = []; this.stray = []; this.ways = this.ways.map(w => new Way(w.strokes)); return 'miss' as const }
  /** The lines that were not accepted have faded from the page, so they no longer count. */
  forget() { this.stray = [] }
  move(to: Pt) {
    if (this.done) { if (this.at) this.more += dist(this.at, to); this.at = to; this.now.push(to); for (const w of this.ways) if (!w.done) w.move(to) } else { const from = this.now.at(-1) ?? to, n = Math.max(1, Math.ceil(dist(from, to) / 2)); for (let k = 1; k <= n; k++) this.now.push(mix(from, to, k / n)); for (const w of this.ways) w.move(to) }
  }
  /** The finger left the screen: was it a whole stroke, a part of one, or something else? */
  lift(cancel = false): Lifted {
    const now = this.now; this.at = null; this.now = []
    if (this.done && !cancel && this.ways.some(w => w.done && w.tail(now))) { for (const w of this.ways) if (!w.done) w.lift(true); this.more = 0; return null }
    // The line may also belong to a longer way of writing the same, such as the bar of a 7.
    if (this.more > 8 && !cancel) { const whole = this.ways.filter(w => !w.done).some(w => w.lift() === 'done' && w.done); if (!whole) return this.again(); this.more = 0; this.good.push(...now); return 'done' }
    this.more = 0; const was = this.done, r = this.ways.map(w => w.lift(cancel))
    if (!cancel) (r.includes('miss') && !r.includes('done') && !r.includes('part') ? this.stray : this.good).push(...now)
    // A line that was not accepted can still show which letter she meant, but only when everything together clearly is that letter.
    if (!was && this.done && (looksLikeAnother(this.letter, this.best.written.flat()) || looksLikeAnother(this.letter, [...this.good, ...this.stray], 1.5) || wrongShape(this.letter, this.best.written.flat()))) return this.again()
    return r.includes('done') ? 'done' : r.includes('part') ? 'part' : r.includes('miss') ? 'miss' : null
  }
}
