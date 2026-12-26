import { LINES } from '../content/lines'
import recorded from '../content/recorded.json'
import same from '../content/same-sound.json'

const TEXT = new Map(LINES.map(l => [l.id, l.text]))
const url = (id: string) => `${import.meta.env.BASE_URL}audio/${id}.mp3`
/** The recording to play for a line: its own, one with the same sound, or one with the same words. */
const have = new Set(recorded), byText = new Map(LINES.filter(l => have.has(l.id)).map(l => [l.text, l.id]))
export function fileFor(id: string): string | null {
  const twin = (same as Record<string, string>)[id]
  return have.has(id) ? id : twin && have.has(twin) ? twin : byText.get(TEXT.get(id)!) ?? null
}
/** Until a line is recorded, the device's own Hebrew voice reads it, if there is one inside the device (nothing is sent anywhere). */
const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis
const hebrew = () => synth?.getVoices().find(v => /^(he|iw)/i.test(v.lang) && v.localService)
/** A bare pointed letter confuses these voices, so a silent א follows it. Lone consonants would come out wrong, so they stay silent. */
const standIn = (id: string) => id.startsWith('end_') ? null : /^syl_[a-z]+$/.test(id) ? TEXT.get(id)! + 'א' : /^syl_\w+_e$/.test(id) ? TEXT.get(id)! + 'ה' : TEXT.get(id)!

/** Some lines have several wordings. One is picked at random, never the same twice in a row, and only among recorded ones. */
const FAMILIES = ['say_next', 'say_again', 'say_build', 'say_trace', 'say_hunt', 'say_looking', 'say_colour', 'say_share', 'yes', 'right']
const said = new Map<string, string>()
export function vary(id: string, rng: () => number = Math.random, recordedOnly = true): string {
  const base = id.replace(/_\d+$/, '')
  if (!FAMILIES.includes(base)) return id
  // After a right answer both kinds are heard: "exactly!" and the kind words of every lesson. Together they never repeat.
  const key = base === 'right' ? 'yes' : base, all = LINES.map(l => l.id).filter(x => { const b = x.replace(/_\d+$/, ''); return b === base || (base === 'say_next' && x === 'say_map') || (base === 'right' && b === 'yes') })
  const ok = all.filter(x => (!recordedOnly || fileFor(x)) && x !== said.get(key)), pick = ok[Math.floor(rng() * ok.length)] ?? id
  said.set(key, pick); return pick
}


/** A line to speak. `text` is what the caption shows when the same recording serves another spelling (לַ and לָ).
 *  `secret` marks the answer to a listening question: it is shown only when nothing can be heard. */
export interface Spoken { id: string; text?: string; secret?: boolean }
export type Line = string | Spoken
export const asked = (id: string, text?: string): Spoken => ({ id, text, secret: true })
export interface Settings { volume: number; /** let the device read lines that have no recording */ spare: boolean }
export interface SayOptions { signal?: AbortSignal; /** run something when this share of the line has been spoken */ at?: [number, () => void] }

/** Something she may want to hear again: a story, a question or an explanation. Praise and single sounds are not. */
const AGAIN = /^(say|story|tale|mark|game|tab|n?lvl|help|track|wind|trip|book|talk|know|hi)_/
/** Shown while a question is only heard. */
const LISTEN = 'הַקְשִׁיבִי טוֹב…'.normalize('NFC')
/** What is written under each line. A sentence that leads into a sound stays on the screen together with it, and a number said in two parts is written as a whole.
 *  `cover` is shown instead while an answer that is asked for can be heard. */
export function captions(lines: Spoken[]): { text: string; cover?: string }[] {
  const raw = (l: Spoken) => (l.text ?? TEXT.get(l.id) ?? '').normalize('NFC'), out: { text: string; cover?: string }[] = []
  let lead = '', told = LISTEN // the instruction before the question may stay
  lines.forEach((l, i) => {
    const before = lines[i - 1]; let own = raw(l)
    if (i && !l.text && l.id.startsWith('and_') && before.id.startsWith('num_') && !before.text) own = `${raw(before)} ${own}`
    else if (!l.text && l.id.startsWith('num_') && lines[i + 1]?.id.startsWith('and_') && !lines[i + 1].text) own = `${own} ${raw(lines[i + 1])}`
    const opens = !l.secret && l.id.startsWith('say_') && !/[.!?]$/.test(own), says = !l.secret && l.id.startsWith('say_')
    if (says) lead = ''
    const text = lead && !own.startsWith(lead) ? `${lead} ${own}` : own
    out.push(l.secret ? { text, cover: lead || told } : { text })
    if (!l.secret) told = AGAIN.test(l.id) ? own : LISTEN
    if (opens) lead = own; else if (/[.!?]$/.test(own)) lead = ''
  })
  return out
}
/** After this long without a sound a recording that does not start is given up, and its words are shown to be read. */
const PATIENCE = 3000
/** How many recordings stay in memory. */
const KEEP = 320
/** Heard in every lesson and on every walk. Stories, words and long explanations are not here. */
const ALWAYS = { letters: recorded.filter(id => /^(yes|say_(next|again|build|trace|hunt|colour|share|map|look))/.test(id)), numbers: recorded.filter(id => /^(yes|right|num|and|op)_|^say_n_(here|spin|same|away|join|look|put|write)/.test(id)) }

/** Speaks lines one after another and shows their text. One player is reused, so one tap allows sound on phones. */
export class Voice {
  private el = new Audio()
  private files = new Map<string, string>()
  private stop: (() => void) | null = null
  private last: Line[] = []
  private ctx: AudioContext | null = null
  private set: Settings = { volume: 1, spare: true }
  settings(s: Settings) { this.set = s; this.el.volume = s.volume; this.el.muted = s.volume === 0 }
  constructor(private show: (text: string) => void) {
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.el.pause(); synth?.pause() } else synth?.resume(); if (!document.hidden) { if (this.stop && this.el.src) this.el.play().catch(() => {}) } })
  }
  /** Called inside the first tap: some phones allow the device voice only after that. */
  unlock() { try { if (synth) { synth.getVoices(); synth.speak(new SpeechSynthesisUtterance('')) } } catch { /* captions remain */ } }
  /** Fetches quietly what is heard all the time in this world, so nothing waits later. Everything else comes when it is about to be needed. */
  async preload(world: 'letters' | 'numbers' = 'letters') { await this.fetch(ALWAYS[world], this.fetching = {}) }
  /** These will be needed in a moment: they are fetched now, before anything else. */
  async ready(ids: readonly string[]) { await this.fetch([...new Set(ids.map(fileFor))].filter(id => id !== null)) }
  /** `turn`: a quiet list that stops when another one takes its place. */
  private async fetch(ids: readonly string[], turn?: object) {
    const todo = ids.filter(id => !this.files.has(id) && !this.coming.has(id))
    await Promise.all([0, 1, 2, 3].map(async () => {
      for (let id = todo.shift(); id && (!turn || this.fetching === turn); id = todo.shift()) {
        this.coming.add(id); try { const r = await fetch(url(id), { priority: turn ? 'low' : 'auto' } as RequestInit); if (r.ok) this.keep(id, await r.blob()) } catch { /* the direct address is used instead */ } finally { this.coming.delete(id) }
      }
    }))
  }
  private coming = new Set<string>()
  private fetching: object = {}
  private keep(id: string, blob: Blob) {
    const old = this.files.get(id); if (old) URL.revokeObjectURL(old)
    this.files.set(id, URL.createObjectURL(blob))
    for (const [k, v] of this.files) { if (this.files.size <= KEEP) break; if (v === this.el.src) continue; URL.revokeObjectURL(v); this.files.delete(k) }
  }
  /** The address of a recording. One that is used again moves to the end of the line. */
  private address(id: string): string { const f = this.files.get(id); if (!f) return url(id); this.files.delete(id); this.files.set(id, f); return f }
  /** Starts at once (no waiting first), so it also works directly inside a tap. A new call replaces the old one. */
  async say(lines: Line[], o: SayOptions = {}): Promise<void> {
    const all = lines.map((l): Spoken => typeof l === 'string' ? { id: vary(l) } : { ...l, id: vary(l.id) }), ids = all.map(l => l.id), written = captions(all)
    this.stop?.(); if (ids.length > 1 && this.set.volume) void this.ready(ids.slice(1)) // no pause between the parts
    if (ids.some(id => AGAIN.test(id) || (id.startsWith('word_') && ids.length === 1))) this.last = all
    let live = true
    const end = () => { live = false }
    this.stop = end
    for (let i = 0; i < ids.length && live; i++) {
      if (o.signal?.aborted) break
      await this.one(ids[i], written[i].text, o, i === 0, written[i].cover)
      if (this.stop !== end) live = false
    }
    if (this.stop === end) this.stop = null
  }
  /** What the speaker button says from now on, without saying it now. */
  remind(lines: Line[]) { this.last = lines }
  repeat() { if (this.last.length && !this.stop) void this.say(this.last) }
  hush() { this.stop?.(); this.stop = null; this.el.pause(); synth?.cancel() }

  /** `cover` is shown in place of the answer for as long as it can be heard. */
  private one(id: string, text: string, o: SayOptions, first: boolean, cover?: string): Promise<void> {
    const parts = text.length > 60 ? text.split(/(?<=[.!?])\s+/) : [text], total = parts.join('').length
    let shown = -1, marked = first && o.at ? false : true
    const progress = (k: number) => {
      let sum = 0, n = 0
      while (n < parts.length - 1 && (sum += parts[n].length) / total <= k) n++
      if (n !== shown) this.show(parts[shown = n])
      if (!marked && k >= o.at![0]) { marked = true; o.at![1]() }
    }
    let covered = cover !== undefined && !!fileFor(id) && this.set.volume > 0
    if (covered) this.show(cover!); else progress(0)
    return new Promise(done => {
      const el = this.el, quiet = 900 + text.length * 75
      let spent = 0, before = performance.now(), silent = false, speech: SpeechSynthesisUtterance | null = null, over = false
      const finish = () => {
        if (over) return
        over = true; if (speech) speech.onend = speech.onerror = null
        clearInterval(timer); el.onended = el.onerror = null; o.signal?.removeEventListener('abort', cut)
        if (this.stop === cut) this.stop = outer
        if (!marked && !o.signal?.aborted) { marked = true; o.at![1]() }
        done()
      }
      const outer = this.stop
      const cut = () => { outer?.(); el.pause(); synth?.cancel(); finish(); if (this.stop === outer) this.stop = null }
      this.stop = cut
      el.onended = finish
      el.onerror = () => { silent = true; spent = 0 }
      const timer = setInterval(() => {
        const now = performance.now(), d = el.duration
        if (!document.hidden) spent += Math.min(1500, now - before)
        before = now
        if (!silent && !el.currentTime && spent > PATIENCE) { silent = true; spent = 0; el.onended = el.onerror = null; el.pause() } // it does not start: she reads instead, and it may not begin in the middle
        if (silent) covered = false
        if (covered) { if (spent > (d ? d * 1000 : 6000) + 4000) finish() }
        else if (silent) { progress(Math.min(1, spent / quiet)); if (spent > (speech ? quiet * 2.5 + 2500 : quiet)) finish() }
        else { if (d) progress(el.currentTime / d); if (spent > (d ? d * 1000 : 6000) + 4000) finish() } // never leave her stuck
      }, 60)
      o.signal?.addEventListener('abort', cut)
      const file = fileFor(id)
      if (!file) {
        silent = true; el.pause(); const v = this.set.spare && this.set.volume ? hebrew() : undefined, words = standIn(id)
        if (v && words) { speech = new SpeechSynthesisUtterance(words); speech.voice = v; speech.lang = v.lang; speech.rate = 0.85; speech.volume = this.set.volume; speech.onerror = () => { speech = null }; speech.onend = () => { if (spent > quiet * 0.35) finish(); else speech = null } /* some devices end at once without a sound: then the text stays long enough to read */; synth!.speak(speech) }
        return
      }
      el.src = this.address(file)
      el.play().catch(e => { if (e?.name !== 'AbortError') { silent = true; spent = 0 } })
    })
  }

  private tune = 0
  /** A quiet music box under a scene. The melody is made up here from five notes, a little different every time. */
  music(on: boolean) {
    clearInterval(this.tune); this.tune = 0; if (!on || !this.set.volume) return
    try {
      const c = this.ctx ??= new AudioContext(), notes = [0, 2, 4, 7, 9, 12, 14], bass = [0, -3, -7, -5]; void c.resume(); let beat = 0, at = 3, next = c.currentTime + 0.1
      const pling = (half: number, t: number, loud: number, long: number) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 523.25 * 2 ** (half / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * this.set.volume, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(c.destination); o.start(t); o.stop(t + long + 0.05) }
      this.tune = window.setInterval(() => {
        if (document.hidden) { next = c.currentTime + 0.1; return }
        while (next < c.currentTime + 0.5) {
          const bar = Math.floor(beat / 6), n = beat % 6
          if (!n) pling(bass[bar % 4] - 12, next, 0.022, 1.9)
          if (n % 2 === 0 || Math.random() < 0.35) { at = Math.max(0, Math.min(notes.length - 1, at + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)])); pling(notes[at], next, 0.016, 1.1) }
          beat++; next += 0.27
        }
      }, 120)
    } catch { /* a scene without music is fine */ }
  }
  /** Small soft bell; higher steps for progress. There is no "wrong" sound. */
  chime(step = 0) {
    if (!this.set.volume) return
    try {
      const c = this.ctx ??= new AudioContext(); void c.resume()
      const f = 523.25 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(step, 5)] / 12), t = c.currentTime
      for (const [m, loud] of [[1, 0.09], [2, 0.03]]) { const v = loud * this.set.volume; const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.75) }
    } catch { /* a missing bell is fine */ }
  }
}
