import { readDigit } from './digits'
import type { Reading } from './penmanship'
import type { Pt } from './strokes'

/** Reading what she wrote. Everything stays on her device. */
let worker: Worker | null | undefined, last = 0
const waiting = new Map<number, (r: (Reading | null)[] | null) => void>()
function start(): Worker | null {
  if (worker !== undefined) return worker
  try {
    const w = worker = new Worker(new URL('./reader.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e: MessageEvent<{ id: number; read: (Reading | null)[] }>) => { waiting.get(e.data.id)?.(e.data.read) }
    // It could not be loaded: the simple reader does the work now, and the next lesson tries again.
    w.onerror = () => { w.terminate(); worker = undefined; for (const f of [...waiting.values()]) f(null) }
  } catch { worker = null }
  return worker
}
/** Loads the reader before it is needed. */
export const warmUp = () => { start()?.postMessage({ id: 0, pages: [], expected: [] }) }
/** Without the big reader: her lines beside the neat digits. What would be right gets the benefit of the doubt. */
const simply = (pages: Pt[][][], expected: number[]) => pages.map((p, i): Reading | null => { const r = readDigit(p); return r && { digit: r.digit, sure: r.sure || r.digit === expected[i], note: null } })
/** Reads one digit on every page. `expected`: what would be right there. */
export function read(pages: Pt[][][], expected: number[], patience = 5000): Promise<(Reading | null)[]> {
  const w = start(), id = ++last; if (!w) return Promise.resolve(simply(pages, expected))
  return new Promise(done => {
    const end = (r: (Reading | null)[] | null) => { clearTimeout(t); waiting.delete(id); done(r ?? simply(pages, expected)) }, t = setTimeout(() => end(null), patience)
    waiting.set(id, end); w.postMessage({ id, pages, expected })
  })
}
