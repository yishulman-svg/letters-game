import type { Line, Voice } from '../audio/voice'
import { AGES, AMOUNTS, CHOICES, meaning, MOODS, TALK_LINES } from '../content/talks'
import { LETTERS } from '../content/letters'
import { lighten, isWord, MAX_NAME, type About, type Topic } from '../learning/about'
import { clusters, strip } from '../learning/hebrew'
import { pickChoices } from '../learning/choices'
import type { Screen } from '../ui/screen'
import { confirm, pick, spell, type Tile } from '../ui/talk'
import { read } from './reader'
import { guess, guessWord } from './spell'
import { smooth, strokesOf, type Pt } from './strokes'

export interface Talk { /** stores what she has answered so far */ keep(): void; screen: Screen; voice: Voice; signal: AbortSignal; /** her level in the letters, 1 to 4 */ level: number; /** and in the numbers, 1 to 3 */ numbers: number; /** small pictures of objects, by name */ pictures(things: string[]): Map<string, string> }
const DIGITS = [...'123456789']
/** Which digit it is when nobody knows what is right: every possible answer is asked about, and the one that comes back most often is suggested. */
export async function anyDigit(page: Pt[][], fair: number[]): Promise<string[]> {
  const votes = new Map<number, number>()
  for (const r of await read(fair.map(() => page), fair)) if (r) votes.set(r.digit, (votes.get(r.digit) ?? 0) + (r.sure ? 1 : 0.4))
  return [...votes].filter(([d]) => fair.includes(d)).sort((a, b) => b[1] - a[1]).map(([d]) => String(d))
}
/** One short question. The answer is always good. `true`: she answered; it is written into `about`. Leaving or skipping rejects. */
export async function talk(topic: Topic, about: About, { keep, screen, voice, signal, level, numbers, pictures }: Talk): Promise<string | null> {
  const say = (lines: Line[]) => voice.say(lines, { signal }), /** the answers are read to her as well; the question stays written */ offer = (ask: string, answers: string[]) => { const open = new AbortController(), text = TALK_LINES.find(l => l[0] === ask)![1]; void voice.say([ask, ...answers], { signal }).then(() => { if (answers.length && !signal.aborted && !open.signal.aborted) screen.say(text) }); return () => open.abort() }, check = () => { if (signal.aborted) throw new Error('left') }, script = level === 4
  /** She writes, sees what was read, and changes it or writes again. */
  const word = async (ask: Line[], sure: string, least: number, samples?: string[]): Promise<{ text: string; ink: Pt[][][] }> => {
    for (;;) {
      void say(ask); const ink = await spell(screen, signal, MAX_NAME, least, samples); check()
      void say([sure, 'talk_fix']); const seen = await confirm(screen, signal, guessWord(ink, script)); check()
      // A letter she changed is drawn neatly; the others stay in her own hand.
      if (seen && isWord(seen.text)) return { text: seen.text, ink: seen.from.map((n, i) => n >= 0 ? lighten(ink[n]) : seen.text[i] === ' ' ? [] : lighten(strokesOf(seen.text[i]).map(smooth))) }
    }
  }
  if (topic === 'name') {
    const { text, ink } = await word(['talk_name', 'talk_write'], 'talk_is_it', 2)
    about.name = text; about.ink = ink; voice.chime(4); return 'talk_name_ty'
  }
  if (topic === 'mood') { // it is answered kindly and not kept
    const over = offer('talk_mood', MOODS.map(m => `talk_m_${m.id}`)), m = await pick(screen, signal, MOODS.map(m => ({ id: m.id, label: strip(m.text), picture: face(m.id), text: m.text })), 'moods'); over(); check(); return `talk_mood_${m}`
  }
  if (topic === 'letter') {
    void say(level > 2 ? ['talk_letter', 'talk_one'] : ['talk_letter']); let l: string | null = null
    if (level < 3) l = await pick(screen, signal, LETTERS.map(l => l.id).sort((a, b) => a.localeCompare(b, 'he')).map(l => ({ id: l, label: `האות ${l}`, text: l })), 'abc')
    while (!l) { const [page] = await spell(screen, signal, 1, 1); check(); void say(['talk_read', 'talk_fix']); l = (await confirm(screen, signal, [[...new Set([...guess(page, false, script), ...guess(page, true, script)])].slice(0, 4)]))?.text ?? null }
    check(); about.letter = l; voice.chime(4); return 'talk_letter_ty'
  }
  if (topic === 'age' || topic === 'apples') {
    const all = topic === 'age' ? AGES : AMOUNTS, ask = `talk_${topic}`; void say(numbers > 2 ? [ask, 'talk_one'] : [ask]); let n: number
    if (numbers < 3) n = Number(await pick(screen, signal, all.map((n): Tile => ({ id: String(n), label: String(n), ...(numbers === 1 ? { picture: topic === 'age' ? cake(n) : apples(n) } : {}), text: String(n) })), all.length === 4 ? 'amounts four' : 'amounts'))
    else for (;;) {
      const [page] = await spell(screen, signal, 1, 1); check(); const ideas = await anyDigit(page, topic === 'age' ? [4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8, 9]); check()
      void say(['talk_read', 'talk_fix']); const d = await confirm(screen, signal, [ideas], topic === 'age' ? DIGITS.slice(3) : DIGITS); if (d) { n = Number(d.text); break }
    }
    check(); about[topic] = n; keep(); voice.chime(4); await say([`num_${n}`]); check(); return `talk_${topic}_ty`
  }
  const choices = CHOICES[topic], ask = `talk_${topic}`, drawn = level < 4 ? pictures(choices.flatMap(c => c.thing ?? [])) : null, face3 = (c: typeof choices[number]) => c.tint ? { tint: c.tint } : c.thing ? { picture: drawn?.get(c.thing) } : {}
  let id: string
  if (level === 4) id = meaning(topic, (await word([ask, 'talk_word'], 'talk_word_ok', 2, choices.map(c => c.text))).text)
  else {
    const over = offer(ask, choices[0].tint || choices[0].thing ? [] : choices.map(c => c.line)); id = await pick(screen, signal, choices.map(c => ({ id: c.id, label: strip(c.text), ...face3(c), ...(level > 1 || !c.tint && !c.thing ? { text: c.text } : {}) })), level === 1 ? 'pictures' : 'words'); over(); check()
    about[topic] = id; keep(); const chosen = choices.find(c => c.id === id)!; await say([chosen.line]); check()
    if (level === 3) await missing(screen, voice, signal, chosen.text, chosen.line, face3(chosen))
  }
  check(); about[topic] = id; voice.chime(4)
  return choices.some(c => c.id === id) || topic === 'cat' ? `${ask}_ty` : 'talk_other_ty'
}
/** The word of her answer with one letter left out. */
async function missing(screen: Screen, voice: Voice, signal: AbortSignal, text: string, line: string, look: { picture?: string; tint?: string }) {
  const parts = clusters(text), bare = parts.map(strip), fair = bare.flatMap((l, i) => LETTERS.some(x => x.id === l) ? [i] : []), at = fair[Math.floor(Math.random() * fair.length)]; if (at === undefined) return
  const p = document.createElement('p'); p.className = 'model gapped'; parts.forEach((c, i) => { const s = document.createElement('span'); s.textContent = i === at ? '_' : c; if (i === at) s.className = 'hole'; p.append(s) })
  const scene = document.createElement('div'); scene.className = 'gapscene'; if (look.picture) { const i = document.createElement('img'); i.src = look.picture; i.alt = ''; scene.append(i) } else if (look.tint) { const i = document.createElement('i'); i.style.background = look.tint; scene.append(i) } scene.append(p)
  const all = LETTERS.map(l => l.id); void voice.say(['talk_missing', line], { signal })
  await screen.choose(pickChoices({ target: bare[at], known: all, count: 3, kind: 'sound', solid: [] }), bare[at], '', signal, {
    right: () => { const s = p.querySelector('.hole')!; s.textContent = parts[at]; s.classList.add('full'); voice.chime(3); return voice.say([line], { signal }) }, wrong: () => void voice.say(['talk_missing', line], { signal }),
  }, { scene }); if (signal.aborted) throw new Error('left')
}

const picture = (body: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${body}</svg>`)}`
const face = (mood: string) => picture(`<circle cx="60" cy="60" r="50" fill="${mood === 'good' ? '#ffd45e' : mood === 'tired' ? '#c7b0ff' : '#9fd0f7'}"/>${mood === 'tired' ? '<path d="M32 54q9 8 18 0M70 54q9 8 18 0" fill="none" stroke="#2b2140" stroke-width="5" stroke-linecap="round"/>' : '<ellipse cx="42" cy="52" rx="6" ry="8" fill="#2b2140"/><ellipse cx="78" cy="52" rx="6" ry="8" fill="#2b2140"/>'}<path d="${mood === 'good' ? 'M36 72q24 24 48 0' : mood === 'tired' ? 'M48 80h24' : 'M40 86q20 -18 40 0'}" fill="none" stroke="#2b2140" stroke-width="6" stroke-linecap="round"/><circle cx="28" cy="70" r="7" fill="#ff9fc4" opacity=".7"/><circle cx="92" cy="70" r="7" fill="#ff9fc4" opacity=".7"/>`)
const cake = (n: number) => { let s = ''; for (let i = 0; i < n; i++) { const x = 60 + (i - (n - 1) / 2) * 11; s += `<rect x="${x - 2.500}" y="34" width="5" height="24" rx="2" fill="${['#ff7fb0', '#3f7df5'][i % 2]}"/><ellipse cx="${x}" cy="28" rx="3.200" ry="6" fill="#ffb52e"/>` } return picture(`${s}<rect x="10" y="56" width="100" height="44" rx="12" fill="#f6d9a8"/><path d="M10 68q0-12 12-12h76q12 0 12 12q-8 12-17 2q-8 12-17 0q-8 12-16 0q-8 12-17 0q-8 12-16 0q-9 10-17-2z" fill="#ff9fc4"/><rect x="4" y="100" width="112" height="7" rx="3.500" fill="#d8cfe6"/>`) }
const apples = (n: number) => { let s = ''; for (let i = 0; i < n; i++) { const x = 24 + (i % 3) * 36, y = n > 3 ? 36 + Math.floor(i / 3) * 46 : 60; s += `<circle cx="${x}" cy="${y}" r="15" fill="#e8403f"/><path d="M${x} ${y - 13}q2-8 8-10" fill="none" stroke="#8a5230" stroke-width="3.500" stroke-linecap="round"/><ellipse cx="${x - 5}" cy="${y - 5}" rx="4" ry="5" fill="#fff" opacity=".45"/>` } return picture(s) }
