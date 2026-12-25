import type { Line } from '../audio/voice'
import { dueItems } from '../learning/mastery'
import type { Progress } from '../learning/store'
import { NUMBER_LINES, OPEN, STALLS, stallKey, type Task } from './content'

/** What to ask, which answers to offer and how to say it. No pictures here, so everything can be tested. */
type Rng = () => number
const TEXT = new Map(NUMBER_LINES.flatMap(([, rows]) => rows.map(r => [r[0], r[1]] as const)))
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)
export const mixed = <T>(xs: T[], rng: Rng = Math.random): T[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const pairs = (as: number[], bs: (a: number) => number[], kind: Task['kind']): Task[] => as.flatMap(a => bs(a).map(b => ({ kind, a, b })))
const count = (ns: number[]): Task[] => ns.map(a => ({ kind: 'count', a, b: 0 }))

/** The answer. For `compare` it depends on what is asked: the larger number, the smaller one, or the sign (-1, 0, 1). */
export const answerOf = ({ kind, a, b, ask }: Task): number => kind === 'count' ? a : kind === 'sub' ? a - b : kind === 'compare' ? ask === 'sign' ? Math.sign(a - b) : ask === 'less' ? Math.min(a, b) : Math.max(a, b) : a + b
/** The name under which it is remembered. "Which has more", "which has less" and the sign are three different things to know. Two equal sides can only be a question about the sign. */
export const itemOf = ({ kind, a, b, ask }: Task): string => kind === 'count' ? `n_${a}` : `n_${a}${{ add: '+', sub: '-', compare: '?', order: b > 0 ? '>' : '<' }[kind]}${kind === 'order' ? '' : b}${kind === 'compare' && ask && a !== b ? ask === 'less' ? 'L' : 'S' : ''}`
export function taskOf(id: string): Task | null {
  const m = /^n_(\d+)(?:([+\-?<>])(\d*)([LS]?))?$/.exec(id); if (!m) return null
  const a = Number(m[1]), b = Number(m[3] || 0)
  return !m[2] ? { kind: 'count', a, b: 0 } : m[2] === '<' || m[2] === '>' ? { kind: 'order', a, b: m[2] === '>' ? 1 : -1 } : m[2] === '?' ? { kind: 'compare', a, b, ...(a === b || m[4] === 'S' ? { ask: 'sign' as const } : m[4] ? { ask: 'less' as const } : {}) } : { kind: m[2] === '+' ? 'add' : 'sub', a, b }
}

/** Everything a stall may ask in a level. */
export function pool(stall: string, level: number): Task[] {
  switch (stall) {
    case 'apples': return count(range(level === 1 ? 1 : 0, 5))
    case 'bakery': return count(range(6, 10))
    case 'baskets': return pairs(range(level === 3 ? 0 : 1, 9), a => range(level === 3 ? 0 : 1, (level === 1 ? 6 : 10) - a), 'add').filter(t => t.a + t.b > 1)
    case 'doves': return pairs(range(level === 1 ? 3 : 2, level === 1 ? 7 : 10), a => range(level === 3 ? 0 : 1, level === 3 ? a : a - 1), 'sub')
    case 'scales': { const top = [10, 20, 100][level - 1], ns = level === 3 ? range(11, 99) : range(1, top)
      return [...pairs(ns, a => ns.filter(b => b !== a && (level === 1 ? Math.abs(a - b) > 1 : level === 2 || Math.abs(a - b) < 12 || (a % 10) * 10 + Math.floor(a / 10) === b)), 'compare'), ...ns.filter(a => a < top).map((a): Task => ({ kind: 'order', a, b: 1 })), ...(level > 1 ? ns.filter(a => a > 1).map((a): Task => ({ kind: 'order', a, b: -1 })) : [])] }
    case 'crates': return count(range(11, 20))
    // Crossing ten is the point here: at first with 8 or 9, where only a little is missing.
    case 'flowers': return pairs(level === 1 ? [8, 9] : range(level === 2 ? 5 : 2, 9), a => range(11 - a, 9), 'add')
    case 'icecream': return pairs(range(11, level === 1 ? 14 : 18), a => range(level === 1 ? a % 10 : 2, 9).filter(b => b > 0 && a - b > 0 && a - b < 10), 'sub')
    case 'store': return count(level === 1 ? range(1, 10).map(x => x * 10) : range(21, 99))
    case 'train': {
      const tens = range(1, 9).map(x => x * 10), plain = [...pairs(tens, a => tens.filter(b => a + b <= 100), 'add'), ...pairs(tens, a => tens.filter(b => b < a), 'sub')]
      if (level === 1) return plain
      const ns = range(21, 98), easy = [...pairs(ns, a => range(1, 9 - a % 10), 'add'), ...pairs(ns, a => range(1, a % 10), 'sub'), ...pairs(ns, a => tens.filter(b => a + b <= 100), 'add'), ...pairs(ns, a => tens.filter(b => b < a), 'sub')]
      return level === 2 ? easy : [...easy, ...pairs(ns, a => range(Math.max(1, 10 - a % 10), 9).filter(b => a + b <= 100), 'add'), ...pairs(ns, a => range(a % 10 + 1, 9), 'sub')]
    }
  }
  return []
}
/** Numbers for "which one lives here on the line up to 100": far enough apart to be told by eye. */
export function placesNear(n: number, rng: Rng = Math.random): number[] {
  const turned = (n % 10) * 10 + Math.floor(n / 10), out = [n] // 73 for 37 is the likely mistake
  for (const x of [turned, ...mixed(range(3, 97), rng)]) if (out.length < 3 && x > 2 && x < 98 && out.every(o => Math.abs(o - x) >= 18)) out.push(x)
  return out
}
/** Nothing to work out: 4 + 0, 4 - 0, 4 - 4. One in a lesson is enough. */
const easy = (t: Task) => (t.kind === 'add' || t.kind === 'sub') && (!t.a || !t.b || answerOf(t) === 0)
/** What is asked about two numbers in a level: at first which side has more or less, and in the end which sign belongs there. */
const asks = (t: Task, level: number, rng: Rng): Task => t.kind !== 'compare' || t.ask ? t : level === 3 ? { ...t, ask: 'sign' } : rng() < 0.5 ? { ...t, ask: 'less' } : t
/** Whether a stall asks this in a level. Two equal sides belong to the level of the signs. */
export function belongs(t: Task, stall: string, level: number): boolean {
  const all = pool(stall, level), { ask, ...bare } = t
  if (t.kind === 'compare' && t.a === t.b) return stall === 'scales' && level === 3 && all.some(x => x.a === t.a)
  return (ask !== 'sign' || level === 3) && all.some(x => itemOf(x) === itemOf(bare))
}
/** Another exercise of the same kind and about the same size. After she looked at the objects she tries one more on her own. */
export function alike(t: Task, stall: string, level: number, not: string[], rng: Rng = Math.random): Task | undefined {
  const near = pool(stall, level).filter(x => x.kind === t.kind && !not.includes(itemOf({ ...x, ask: t.ask })) && itemOf(x) !== itemOf({ ...t, ask: undefined }))
  const best = near.map(x => [Math.abs(x.a - t.a) + Math.abs(x.b - t.b) * 1.5 + rng() * 3, x] as const).sort((a, b) => a[0] - b[0])[0]
  return best && { ...best[1], ...(t.ask ? { ask: t.ask } : {}) }
}
/** Exercises for one lesson: first what she missed and is due again, then others. Never the same answer twice in a row when it can be helped. */
export function tasks(stall: string, level: number, n: number, p: Pick<Progress, 'items'>, today: string, rng: Rng = Math.random, not: string[] = []): Task[] {
  const all = pool(stall, level), out: Task[] = []
  const due = dueItems(Object.values(p.items).filter(i => { const t = taskOf(i.id); return t && !not.includes(i.id) && belongs(t, stall, level) }), today).slice(0, Math.ceil(n / 2)).map(i => taskOf(i.id)!)
  const rest = mixed(all.filter(t => !not.includes(itemOf(t)) && !due.some(d => d.kind === t.kind && d.a === t.a && d.b === t.b)), rng)
  for (const t of due) out.push(t)
  const same = new Set(all.map(t => t.kind)).size === 1 // else the kinds take turns
  while (out.length < n && rest.length) {
    const last = out[out.length - 1], turn = (t: Task) => !last || t.kind !== last.kind || same, fits = (t: Task) => !last || answerOf(t) !== answerOf(last), enough = out.some(easy)
    let i = rest.findIndex(t => turn(t) && fits(t) && !(enough && easy(t))); if (i < 0) i = Math.max(0, rest.findIndex(fits))
    out.push(asks(rest.splice(i, 1)[0], level, rng))
  }
  return out
}

/** Answers to choose from: the right one, and mistakes that are really made. */
export function options(t: Task, n: number, rng: Rng = Math.random): number[] {
  const { kind, a, b } = t, right = answerOf(t)
  if (kind === 'compare') return [a, b]
  // Whole tens are compared with whole tens.
  const round = right % 10 === 0 && a % 10 === 0 && b % 10 === 0 && Math.max(a, right) >= (kind === 'count' ? 30 : 20)
  const top = round ? 100 : right <= 5 && kind === 'count' ? 5 : right <= 10 ? 10 : right <= 20 ? 20 : 100, turned = right > 10 && right < 100 && right % 10 ? (right % 10) * 10 + Math.floor(right / 10) : -1
  const likely = kind === 'add' ? [right - 1, right + 1, Math.abs(a - b), right - 10, right + 10, turned, Math.max(a, b)]
    : kind === 'sub' ? [right + 1, right - 1, a + b, b, right + 10, right - 10, turned]
      : kind === 'order' ? [a, a - b, right + b, turned] : [right + 1, right - 1, turned, right + 10, right - 10]
  const fits = (x: number) => x !== right && x >= 0 && x <= Math.max(top, right) && (!round || x % 10 === 0)
  const near = [...new Set(likely)].filter(fits), far = mixed(range(0, 100).filter(x => fits(x) && !near.includes(x)), rng).sort((x, y) => Math.abs(x - right) - Math.abs(y - right))
  // One very likely mistake is always there; the others vary.
  const pick = [...near.slice(0, 1), ...mixed(near.slice(1), rng), ...far].slice(0, n - 1)
  return mixed([right, ...pick], rng)
}

/** How a number is said, from at most two recordings: 24 is "twenty" and "and four". */
export const sayNumber = (n: number): string[] => TEXT.has(`num_${n}`) ? [`num_${n}`] : [`num_${Math.floor(n / 10) * 10}`, `and_${n % 10}`]
export const nameOf = (n: number): string => sayNumber(n).map(id => TEXT.get(id)).join(' ')
/** Lines that make one sentence show the whole sentence, not word after word. */
const whole = (ids: string[]): Line[] => { const text = ids.map(id => TEXT.get(id)).join(' '); return ids.map(id => ({ id, text })) }
export const spoken = (n: number): Line[] => whole(sayNumber(n))
const middle = ({ kind, a, b }: Task) => [...sayNumber(a), kind === 'add' ? 'op_plus' : 'op_minus', ...sayNumber(b)]
/** The question, for an exercise shown in digits. */
export const question = (t: Task): Line[] => t.kind === 'count' ? ['say_n_many'] : t.kind === 'compare' ? [t.ask === 'sign' ? 'say_n_sign' : t.ask === 'less' ? 'say_n_less' : 'say_n_more'] : whole(t.kind === 'order' ? [t.b > 0 ? 'say_n_after' : 'say_n_before', ...sayNumber(t.a)] : ['say_n_sum', ...middle(t)])
/** The whole exercise with its answer. */
export const solved = (t: Task): Line[] => t.kind === 'add' || t.kind === 'sub' ? whole([...middle(t), 'op_is', ...sayNumber(answerOf(t))]) : spoken(answerOf(t))
/** As it is written, always from left to right. */
export const written = ({ kind, a, b }: Task): string => kind === 'add' ? `${a} + ${b}` : kind === 'sub' ? `${a} − ${b}` : String(a)

// ---- finished stalls
export const starsAt = (p: Pick<Progress, 'more'>, id: string): number[] => [1, 2, 3].filter(n => p.more.includes(stallKey(n, id)))
/** Stalls that have their colour back. */
export const coloured = (p: Pick<Progress, 'more'>): string[] => STALLS.filter(s => starsAt(p, s.id).length).map(s => s.id)
/** Where Gabi leads: first the grey stalls, then those not yet played in her level. */
export const nextStall = (p: Pick<Progress, 'more' | 'numbers'>): string | undefined => OPEN.find(id => !starsAt(p, id).length) ?? OPEN.find(id => !starsAt(p, id).includes(p.numbers))
