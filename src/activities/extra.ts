import { asked } from '../audio/voice'
import { KEYS } from '../content/keys'
import { LETTERS } from '../content/letters'
import { LINES } from '../content/lines'
import { MARKS, soundOfWear, VOWEL_WORDS, wear, type Mark, type Sound } from '../content/vowels'
import { WORDS } from '../content/words'
import { pickChoices } from '../learning/choices'
import { strip } from '../learning/hebrew'
import type { Step } from '../ui/screen'
import { craft, Left, type Setting } from './craft'
import { readLetter } from './penmanship'
import { FINALS, rankWords, shuffle } from './plan'
import { scriptAlike } from './script'

type Rng = () => number
const ALL = LETTERS.map(l => l.id), GUTTURAL = [...'אחהע'], PLAIN = ALL.filter(l => !'אהעו'.includes(l))
const CHATAF: [string, Sound][] = [['\u05B2', 'a'], ['\u05B1', 'e'], ['\u05B3', 'o']]
/** One mark for each sound, to offer against the one she is learning. Marks that sound the same never meet. */
const OTHER: Record<Exclude<Sound, ''>, string> = { a: '\u05B8', i: '\u05B4', e: '\u05B5', o: 'וֹ', u: 'וּ' }
export interface Round { line: string; options: { text: string; line: string }[]; target: string; start: string }

/** Four questions: first the same letter with different marks, then the same mark on different letters. */
export function vowelRounds(mark: Mark, known: string[], rng: Rng = Math.random): Round[] {
  const chataf = mark.id === 'chataf', pool = chataf ? GUTTURAL : mark.sound ? PLAIN : PLAIN.filter(l => LINES.some(x => x.id === soundOfWear(l, ''))), mine = known.filter(l => pool.includes(l)), letters = shuffle(mine.length > 3 ? mine : pool, rng)
  return [0, 1, 2, 3].map(n => {
    const letter = letters[n % letters.length], [sign, sound] = chataf ? CHATAF[n % 3] : [mark.sign, mark.sound], text = wear(letter, sign), line = soundOfWear(letter, sound)
    if (n < 2 || chataf) {
      const rest = shuffle((Object.entries(OTHER) as [Sound, string][]).filter(([s]) => s !== sound), rng).slice(0, 2)
      return { line, target: text, start: letter, options: shuffle([{ text, line }, ...rest.map(([s, m]) => ({ text: wear(letter, m), line: soundOfWear(letter, s) }))], rng) }
    }
    const others = pickChoices({ target: letter, known: pool, count: 3, kind: 'sound', solid: [], rng })
    return { line, target: text, start: '\u25CC' + sign, options: others.map(l => ({ text: wear(l, sign), line: soundOfWear(l, sound) })) }
  })
}

const VOWEL_STEPS: Step[] = ['story', 'hunt', 'build']
/** One vowel mark: meet it, hear it, read words with it. */
export async function playVowel(l: Setting, mark: Mark): Promise<boolean> {
  const { screen, voice, signal, world, progress } = l, { check, say, wait, attempt, strike, buildWord, today } = craft(l), id = `m_${mark.id}`
  try {
    screen.tint(mark.tint); world.pose('idle')
    screen.activity('story', VOWEL_STEPS)
    const show = mark.id === 'chataf' ? CHATAF.map(([s]) => ['ח', s]) : [['ל', mark.sign], ['מ', mark.sign], ['ש', mark.sign]]
    screen.meet(show.map(([c, s]) => ({ text: wear(c, s), bare: wear(c, s.length > 1 ? 'ו' : '') })))
    await say([`mark_${mark.id}`]); await wait(300)
    for (const [c, s] of show) await say([{ id: soundOfWear(c, mark.id === 'chataf' ? CHATAF.find(x => x[0] === s)![1] : mark.sound), text: wear(c, s) }])
    await wait(400)

    screen.activity('hunt', VOWEL_STEPS); const go = attempt(id)
    for (const r of vowelRounds(mark, progress.done)) {
      void voice.say(['say_looking', asked(r.line, r.target)], { signal })
      await screen.choose(r.options.map(o => o.text), r.target, r.target, signal, {
        right: () => { voice.chime(2); return voice.say([{ id: r.line, text: r.target }], { signal }) },
        wrong: x => { go.miss(); void voice.say(['say_chose', { id: r.options.find(o => o.text === x)!.line, text: x }, 'say_looking', asked(r.line, r.target)], { signal }) },
      }, { start: `<i>${r.start}</i>` }); check()
    }
    screen.clear(); world.pose('cheer'); await say(['yes_1'])

    screen.activity('build', VOWEL_STEPS); world.pose('idle')
    const words = rankWords(mark.words, () => 0, { items: progress.items, today, recent: progress.recent }).slice(0, 2)
    for (const w of words) await buildWord(w, progress.done, false, 1, go.miss)
    go.pass()
    return finish(l, id)
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e } finally { strike(); screen.activity(null) }
}

const SCRIPT_STEPS: Step[] = ['story', 'trace', 'hunt', 'build']
/** Print letters and their handwritten twins, for one question. */
export function scriptChoices(letter: string, rng: Rng = Math.random): string[] {
  const out = [letter]
  for (const x of shuffle(ALL, rng)) if (out.length < 3 && out.every(o => o !== x && !scriptAlike(o, x) && !LETTERS.find(l => l.id === o)!.looksLike.includes(x))) out.push(x)
  return shuffle(out, rng)
}
/** Words for handwriting: with this letter, and short ones first. */
const scriptWords = (letter: string) => [...WORDS, ...VOWEL_WORDS.filter(v => !WORDS.some(w => w.id === v.id))].filter(w => { const t = strip(w.text); return t.includes(letter) || t.includes(FINALS[letter]?.shape ?? (letter === 'צ' ? 'ץ' : letter)) })
/** One handwritten letter: see it next to print, write it, find it, and build a word in handwriting. */
export async function playScript(l: Setting, letter: string, count = 1): Promise<boolean> {
  const { screen, voice, signal, world, progress } = l, { check, say, wait, attempt, strike, buildWord, today, howToWrite } = craft(l), id = `k${letter}`, name = `name_${KEYS[letter]}`
  const final = letter === 'צ' ? { shape: 'ץ', name: 'name_tzadi_sofit' } : FINALS[letter]
  try {
    const go = attempt(id); world.pose('idle'); screen.activity('story', SCRIPT_STEPS)
    screen.meet([{ text: letter }, { text: letter, cls: 'ktav' }]); await say(['say_script', name]); await wait(900)

    screen.activity('trace', SCRIPT_STEPS); void voice.say(['say_trace'], { signal })
    for (const [shape, guided, sound] of [[letter, true, name], [letter, false, name], ...(final ? [[final.shape, true, final.name]] : [])] as [string, boolean, string][]) {
      if (shape !== letter) void voice.say(['say_final'], { signal })
      const { arrows, free } = await screen.trace(`k${shape}`, guided, signal, n => voice.chime(n), () => void voice.say(['say_trace'], { signal }), async lines => readLetter(`k${shape}`, lines)); check(); if (arrows) go.miss(); await say([sound]); if (free?.note) await howToWrite(`k${shape}`, free.lines)
    }
    screen.clear(); world.pose('cheer'); await say(['yes_1'])

    screen.activity('hunt', SCRIPT_STEPS); world.pose('idle')
    for (const toScript of [true, false]) {
      const ask = toScript ? 'say_find_script' : 'say_find_print'; void voice.say([ask], { signal })
      await screen.choose(scriptChoices(letter), letter, '', signal, { right: () => { voice.chime(2); return voice.say([name], { signal }) }, wrong: x => { go.miss(); void voice.say([`name_${KEYS[x]}`, ask], { signal }) } }, { start: letter, frame: toScript ? 'given' : 'given ktav', tiles: toScript ? 'ktav' : '' }); check()
    }
    screen.activity('build', SCRIPT_STEPS)
    const words = rankWords(scriptWords(letter), w => strip(w.text).length * 4, { items: progress.items, today, recent: progress.recent, kind: 'script_' }).slice(0, count)
    for (const w of words) await buildWord(w, progress.done, true, 1, go.miss)
    go.pass()
    return finish(l, id)
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e } finally { strike(); screen.activity(null) }
}
function finish(l: Setting, id: string): boolean {
  const fresh = !l.progress.more.includes(id)
  if (fresh) { l.progress.more.push(id); l.save() }
  l.world.pose('cheer'); return fresh
}
export const markOf = (id: string): Mark => MARKS.find(m => m.id === id)!
