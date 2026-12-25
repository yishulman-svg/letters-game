const rest = (ms: number) => new Promise<void>(r => setTimeout(r, ms))
/** Fails when it takes longer than `ms`, so nobody waits for an answer that never comes. The signal ends whatever is still being fetched: a new try then really asks again. */
export const within = <T>(ms: number, work: (signal: AbortSignal) => Promise<T>): Promise<T> => new Promise((ok, no) => {
  const stop = new AbortController(), t = setTimeout(() => { const late = new Error('took too long'); no(late); stop.abort(late) }, ms)
  work(stop.signal).then(ok, e => { no(e); stop.abort(e) }).finally(() => clearTimeout(t))
})
/** Tries again by itself after the given pauses; the last failure is passed on. */
export async function again<T>(work: () => Promise<T>, pauses = [0, 1200, 4000]): Promise<T> {
  let why: unknown
  for (const ms of pauses) { if (ms) await rest(ms); try { return await work() } catch (e) { why = e; console.warn(e) } }
  throw why
}

/** A part of the world that comes later. It is fetched again by itself a few times, and once more whenever somebody asks for it. */
export class Later {
  state: 'loading' | 'ready' | 'failed' = 'loading'
  private busy: Promise<boolean> | null = null
  constructor(private bring: () => Promise<void>, private pauses = [0, 1500, 5000]) {}
  /** True when it is here. Never throws. */
  get(): Promise<boolean> { return this.state === 'ready' ? Promise.resolve(true) : this.busy ??= this.run().finally(() => { this.busy = null }) }
  private async run() {
    this.state = 'loading'
    for (const ms of this.pauses) { if (ms) await rest(ms); try { await this.bring(); this.state = 'ready'; return true } catch (e) { console.warn(e) } }
    this.state = 'failed'; return false
  }
}
