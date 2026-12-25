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
const FAMILIES = ['say_next', 'say_again', 'say_build', 'say_trace', 'say_hunt', 'say_looking', 'say_colour', 'say_share', 'yes']
const said = new Map<string, string>()
export function vary(id: string, rng: () => number = Math.random, recordedOnly = true): string {
  const base = id.replace(/_\d+$/, '')
  if (!FAMILIES.includes(base)) return id
  const all = LINES.map(l => l.id).filter(x => x.replace(/_\d+$/, '') === base || (base === 'say_next' && x === 'say_map'))
  const ok = all.filter(x => (!recordedOnly || fileFor(x)) && x !== said.get(base)), pick = ok[Math.floor(rng() * ok.length)] ?? id
  said.set(base, pick); return pick
}


/** A line to speak. `text` is what the caption shows when the same recording serves another spelling (לַ and לָ).
 *  `secret` marks the answer to a listening question: it is shown only when nothing can be heard. */
export interface Spoken { id: string; text?: string; secret?: boolean }
export type Line = string | Spoken
export const asked = (id: string, text?: string): Spoken => ({ id, text, secret: true })
export interface Settings { volume: number; /** let the device read lines that have no recording */ spare: boolean }
export interface SayOptions { signal?: AbortSignal; /** run something when this share of the line has been spoken */ at?: [number, () => void] }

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
  /** Fetch all lines quietly, so nothing waits later. */
  async preload() {
    const todo = [...recorded]
    await Promise.all([0, 1, 2, 3].map(async () => {
      for (let id = todo.shift(); id; id = todo.shift()) try { const r = await fetch(url(id)); if (r.ok) this.files.set(id, URL.createObjectURL(await r.blob())) } catch { /* the direct address is used instead */ }
    }))
  }
  /** Starts at once (no waiting first), so it also works directly inside a tap. A new call replaces the old one. */
  async say(lines: Line[], o: SayOptions = {}): Promise<void> {
    const all = lines.map((l): Spoken => typeof l === 'string' ? { id: vary(l) } : { ...l, id: vary(l.id) }), ids = all.map(l => l.id), text = (i: number) => (all[i].text ?? TEXT.get(ids[i])!).normalize('NFC')
    this.stop?.()
    if (ids.some(id => id.startsWith('say_') || id.startsWith('story_') || id.startsWith('tale_') || id.startsWith('mark_') || id.startsWith('game_') || id.startsWith('word_') && ids.length === 1)) this.last = all
    let live = true
    const end = () => { live = false }
    this.stop = end
    // A sentence that leads into a sound is shown together with it.
    for (let i = 0; i < ids.length && live; i++) {
      if (o.signal?.aborted) break
      const joined = i > 0 && ids[i - 1].startsWith('say_') && /[^.!?]$/.test(TEXT.get(ids[i - 1])!) ? TEXT.get(ids[i - 1])! : ''
      await this.one(ids[i], `${joined} ${text(i)}`.trim(), o, i === 0, all[i].secret ? joined || null : undefined)
      if (this.stop !== end) live = false
    }
    if (this.stop === end) this.stop = null
  }
  repeat() { if (this.last.length && !this.stop) void this.say(this.last) }
  hush() { this.stop?.(); this.stop = null; this.el.pause(); synth?.cancel() }

  /** `cover` is shown in place of the answer for as long as it can be heard; null leaves the caption as it is. */
  private one(id: string, text: string, o: SayOptions, first: boolean, cover?: string | null): Promise<void> {
    const parts = text.length > 60 ? text.split(/(?<=[.!?])\s+/) : [text], total = parts.join('').length
    let shown = -1, marked = first && o.at ? false : true
    const progress = (k: number) => {
      let sum = 0, n = 0
      while (n < parts.length - 1 && (sum += parts[n].length) / total <= k) n++
      if (n !== shown) this.show(parts[shown = n])
      if (!marked && k >= o.at![0]) { marked = true; o.at![1]() }
    }
    let covered = cover !== undefined && !!fileFor(id) && this.set.volume > 0
    if (covered) { if (cover) this.show(cover) } else progress(0)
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
      el.src = this.files.get(file) ?? url(file)
      el.play().catch(e => { if (e?.name !== 'AbortError') { silent = true; spent = 0 } })
    })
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
