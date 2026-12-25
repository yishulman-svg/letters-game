import { LINES } from '../content/lines'

const TEXT = new Map(LINES.map(l => [l.id, l.text]))
const url = (id: string) => `${import.meta.env.BASE_URL}audio/${id}.mp3`
export interface SayOptions { signal?: AbortSignal; /** run something when this share of the line has been spoken */ at?: [number, () => void] }

/** Speaks lines one after another and shows their text. One player is reused, so one tap allows sound on phones. */
export class Voice {
  private el = new Audio()
  private files = new Map<string, string>()
  private stop: (() => void) | null = null
  private last: string[] = []
  private ctx: AudioContext | null = null
  constructor(private show: (text: string) => void) {
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.el.pause(); else if (this.stop) this.el.play().catch(() => {}) })
  }
  /** Fetch all lines quietly, so nothing waits later. */
  async preload() {
    const todo = LINES.map(l => l.id)
    await Promise.all([0, 1, 2, 3].map(async () => {
      for (let id = todo.shift(); id; id = todo.shift()) try { const r = await fetch(url(id)); if (r.ok) this.files.set(id, URL.createObjectURL(await r.blob())) } catch { /* the direct address is used instead */ }
    }))
  }
  /** Starts at once (no waiting first), so it also works directly inside a tap. A new call replaces the old one. */
  async say(ids: string[], o: SayOptions = {}): Promise<void> {
    this.stop?.()
    if (ids.some(id => id.startsWith('say_') || id.startsWith('story_'))) this.last = ids
    let live = true
    const end = () => { live = false }
    this.stop = end
    // A sentence that leads into a sound is shown together with it.
    for (let i = 0; i < ids.length && live; i++) {
      if (o.signal?.aborted) break
      const joined = i > 0 && ids[i - 1].startsWith('say_') && /[^.!?]$/.test(TEXT.get(ids[i - 1])!) ? `${TEXT.get(ids[i - 1])} ${TEXT.get(ids[i])}` : TEXT.get(ids[i])!
      await this.one(ids[i], joined, o, i === 0)
      if (this.stop !== end) live = false
    }
    if (this.stop === end) this.stop = null
  }
  repeat() { if (this.last.length && !this.stop) void this.say(this.last) }
  hush() { this.stop?.(); this.stop = null; this.el.pause() }

  private one(id: string, text: string, o: SayOptions, first: boolean): Promise<void> {
    const parts = text.length > 60 ? text.split(/(?<=[.!?])\s+/) : [text], total = parts.join('').length
    let shown = -1, marked = first && o.at ? false : true
    const progress = (k: number) => {
      let sum = 0, n = 0
      while (n < parts.length - 1 && (sum += parts[n].length) / total <= k) n++
      if (n !== shown) this.show(parts[shown = n])
      if (!marked && k >= o.at![0]) { marked = true; o.at![1]() }
    }
    progress(0)
    return new Promise(done => {
      const el = this.el, quiet = 900 + text.length * 75
      let spent = 0, before = performance.now(), silent = false
      const finish = () => {
        clearInterval(timer); el.onended = el.onerror = null; o.signal?.removeEventListener('abort', cut)
        if (this.stop === cut) this.stop = outer
        if (!marked && !o.signal?.aborted) { marked = true; o.at![1]() }
        done()
      }
      const outer = this.stop
      const cut = () => { outer?.(); el.pause(); finish(); if (this.stop === outer) this.stop = null }
      this.stop = cut
      el.onended = finish
      el.onerror = () => { silent = true; spent = 0 }
      const timer = setInterval(() => {
        const now = performance.now(), d = el.duration
        if (!document.hidden) spent += Math.min(1500, now - before)
        before = now
        if (silent) { progress(Math.min(1, spent / quiet)); if (spent > quiet) finish() }
        else { if (d) progress(el.currentTime / d); if (spent > (d ? d * 1000 : 6000) + 4000) finish() } // never leave her stuck
      }, 60)
      o.signal?.addEventListener('abort', cut)
      el.src = this.files.get(id) ?? url(id)
      el.play().catch(e => { if (e?.name !== 'AbortError') { silent = true; spent = 0 } })
    })
  }

  /** Small soft bell; higher steps for progress. There is no "wrong" sound. */
  chime(step = 0) {
    try {
      const c = this.ctx ??= new AudioContext(); void c.resume()
      const f = 523.25 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(step, 5)] / 12), t = c.currentTime
      for (const [m, v] of [[1, 0.09], [2, 0.03]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.75) }
    } catch { /* a missing bell is fine */ }
  }
}
