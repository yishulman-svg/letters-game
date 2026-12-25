const rest = (ms: number) => new Promise<void>(r => setTimeout(r, ms))
/** Fails when it takes longer than `ms`, so nobody waits for an answer that never comes. */
export const within = <T>(ms: number, p: Promise<T>): Promise<T> => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('took too long')), ms); p.then(ok, no).finally(() => clearTimeout(t)) })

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
