import { KEYS } from '../content/keys'
import { LETTERS } from '../content/letters'
import { VOWEL_WORDS, wear, soundOfWear, type Sound } from '../content/vowels'
import { WORDS, type Word } from '../content/words'
import { pickChoices } from '../learning/choices'
import { clusters, strip, units } from '../learning/hebrew'
import { isMastered, type Item } from '../learning/mastery'
import { asked } from '../audio/voice'
import { bridgePicture, candlesPicture, envelopesPicture } from '../ui/pictures'
import type { Step } from '../ui/screen'
import { craft, Left, type Setting } from './craft'
import { shuffle, soundOf, sylText } from './plan'

type Rng = () => number
export type Game = 'envelopes' | 'bingo' | 'bridge' | 'candles'
const ALL = LETTERS.map(l => l.id), ALL_WORDS = [...new Map([...WORDS, ...VOWEL_WORDS].map(w => [w.id, w])).values()]
const ONE: Step[] = ['hunt']
const by = (id: string) => LETTERS.find(l => l.id === id)!

// ---- the two envelopes
const CLASS: Record<string, string> = { ע: '', א: '', ה: '', ח: 'X', 'כ\u05BF': 'X', ך: 'X', ט: 'T', ת: 'T', ק: 'K', כ: 'K', 'ב\u05BF': 'V', ו: 'V', ם: 'מ', ן: 'נ', ץ: 'צ', ף: 'פ\u05BF' }
/** Words with the same key sound the same, like לַח and לָךְ: they are never offered against each other. */
export const soundKey = (text: string): string => clusters(text).map(c => {
  const u = units(c)[0], n = c.normalize('NFD'), v = /[\u05B7\u05B8\u05B2]/.test(n) ? 'a' : /\u05B4/.test(n) ? 'i' : /[\u05B5\u05B6\u05B1]/.test(n) ? 'e' : /[\u05B9\u05BA\u05B3]/.test(n) ? 'o' : /\u05BB|\u05D5\u05BC/.test(n) ? 'u' : ''
  return (CLASS[u] ?? u) + v
}).join('')
/** Words for one round: missed ones first, then ones whose day has come, and always a few new ones while there are any.
 *  Words that need no practice today come only when nothing else is left. */
export function envelopeRound(items: Record<string, Item>, today: string, rng: Rng = Math.random, count = 5): Word[] {
  const sorted = (keep: (i: Item | undefined) => boolean, score: (w: Word, i: Item) => number) => ALL_WORDS.filter(w => keep(items[`word_${w.id}`])).map(w => [score(w, items[`word_${w.id}`]) + rng() * 15, w] as const).sort((a, b) => a[0] - b[0]).map(x => x[1])
  const due = sorted(i => !!i && i.due <= today, (_, i) => i.days ? 20 + i.days * 20 : 0), fresh = sorted(i => !i, w => clusters(w.text).length * 20), rest = sorted(i => !!i && i.due > today, (_, i) => i.days * 20)
  const old = due.slice(0, Math.max(count - 2, count - fresh.length)), out = [...old, ...fresh.slice(0, count - old.length)]
  return [...out, ...rest].slice(0, count)
}
/** The word with two others of about the same length that sound different. */
export function wordChoices(w: Word, rng: Rng = Math.random): Word[] {
  const size = clusters(w.text).length, out = [w]
  const near = shuffle(ALL_WORDS, rng).sort((a, b) => Math.abs(clusters(a.text).length - size) - Math.abs(clusters(b.text).length - size))
  for (const x of near) if (out.length < 3 && out.every(o => soundKey(o.text) !== soundKey(x.text))) out.push(x)
  return shuffle(out, rng)
}

// ---- bingo
/** Eight letters around the free square in the middle: no two sound alike, and look-alikes only when both are mastered. */
export function bingoBoard(known: string[], solid: string[], rng: Rng = Math.random): string[] {
  const usable = ALL.filter(l => l !== 'ץ'), out: string[] = []
  for (const l of [...shuffle(known.filter(k => usable.includes(k)), rng), ...shuffle(usable, rng)]) {
    if (out.length === 8) break
    const fits = (o: string) => o !== l && !by(o).soundsLike.includes(l) && !by(l).soundsLike.includes(o) && ((!by(o).looksLike.includes(l) && !by(l).looksLike.includes(o)) || (solid.includes(o) && solid.includes(l)))
    if (out.every(fits)) out.push(l)
  }
  return shuffle(out, rng)
}
const LINES3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
export const wonLine = (marked: ReadonlySet<number>): number[] | null => LINES3.find(l => l.every(i => marked.has(i))) ?? null

// ---- the bridge of look-alikes
const PAIRS: [string, string][] = [['ב', 'כ'], ['ד', 'ר'], ['ה', 'ח'], ['ו', 'ז'], ['ם', 'ס']]
const base = (l: string) => l === 'ם' ? 'מ' : l
/** Six steps. Look-alikes come only after she knows both; until then the letters look clearly different. */
export function bridgeRounds(known: string[], rng: Rng = Math.random, count = 6): { pair: [string, string]; target: string; alike: boolean }[] {
  const alike = shuffle(PAIRS.filter(p => p.every(l => known.includes(base(l)))), rng); let used = 0
  return Array.from({ length: count }, (_, n) => {
    if (alike.length && (n % 2 === 0 || alike.length > 2)) { const p = alike[used++ % alike.length]; return { pair: shuffle(p, rng) as [string, string], target: p[Math.floor(rng() * 2)], alike: true } }
    const pool = known.filter(l => l !== 'ץ'), from = pool.length > 2 ? pool : ALL.filter(l => l !== 'ץ'), target = from[Math.floor(rng() * from.length)]
    const other = shuffle(ALL.filter(l => l !== 'ץ' && l !== target && !by(target).looksLike.includes(l) && !by(l).looksLike.includes(target)), rng)[0]
    return { pair: shuffle([target, other], rng) as [string, string], target, alike: false }
  })
}
export const nameOf = (l: string) => l === 'ם' ? 'name_mem_sofit' : `name_${KEYS[l]}`

// ---- candles
const SIGNS: [Sound, string][] = [['a', '\u05B8'], ['i', '\u05B4'], ['e', '\u05B5'], ['o', 'וֹ'], ['u', 'וּ']]
/** Eight syllables, each with another letter. */
export function candleRounds(known: string[], rng: Rng = Math.random): { target: string; line: string; options: { text: string; line: string }[] }[] {
  const plain = ALL.filter(l => !'וץ'.includes(l)), mine = shuffle(known.filter(l => plain.includes(l)), rng), letters = [...mine, ...shuffle(plain.filter(l => !mine.includes(l)), rng)].slice(0, 8)
  return letters.map((l, n) => {
    const [sound, sign] = SIGNS[Math.floor(rng() * SIGNS.length)], make = (x: string, s: Sound, m: string) => ({ text: wear(x, m), line: soundOfWear(x, s) }), right = make(l, sound, sign)
    const options = n % 2 ? shuffle([right, ...shuffle(SIGNS.filter(s => s[0] !== sound), rng).slice(0, 2).map(([s, m]) => make(l, s, m))], rng)
      : pickChoices({ target: l, known: plain, count: 3, kind: 'sound', solid: [], rng }).map(x => make(x, sound, sign))
    return { target: right.text, line: right.line, options }
  })
}

/** Recognising a letter in a game is remembered apart from its lesson. */
export const inGame = (letter: string) => `game_${letter}`
/** Plays one game to its end. Nothing is timed, and nothing is lost by a wrong answer. */
export async function playGame(l: Setting, game: Game): Promise<boolean> {
  const { screen, voice, signal, world, progress } = l, { check, say, wait, attempt, strike, today } = craft(l)
  const solid = ALL.filter(x => progress.items[x] && isMastered(progress.items[x]))
  try {
    world.pose('idle'); screen.activity('hunt', ONE); screen.tint('#7c4dff')
    if (game === 'envelopes') {
      const pic = envelopesPicture(), count = () => { const ws = ALL_WORDS.filter(w => progress.items[`word_${w.id}`]), m = ws.filter(w => isMastered(progress.items[`word_${w.id}`])).length; pic.count(ws.length - m, m) }
      count(); let intro = ['game_envelopes']
      for (const w of envelopeRound(progress.items, today)) {
        const line = `word_${w.id}`, options = wordChoices(w), was = !!progress.items[line] && isMastered(progress.items[line]), go = attempt(line)
        void voice.say([...intro, asked(line)], { signal }); intro = []
        await screen.choose(options.map(o => o.text), w.text, '', signal, {
          right: tile => { voice.chime(2); go.pass(); const now = isMastered(progress.items[line]); pic.post(tile, now); setTimeout(count, 700); return voice.say(now && !was ? [line, 'say_mastered'] : [line], { signal }) },
          wrong: x => { go.miss(); void voice.say([`word_${options.find(o => o.text === x)!.id}`, 'say_again', asked(line)], { signal }) },
        }, { scene: pic.element, tiles: 'words' }); check()
      }
      await wait(600)
    } else if (game === 'bingo') {
      const letters = bingoBoard(progress.done, solid), cells = [...letters.slice(0, 4), '', ...letters.slice(4)], marked = new Set([4]), board = screen.board(cells.map(c => c && sylText(c)), signal)
      let intro = ['game_bingo'], won: number[] | null = null
      while (!won) {
        const left = cells.map((_, i) => i).filter(i => !marked.has(i)), i = left[Math.floor(Math.random() * left.length)], syl = soundOf(cells[i]), go = attempt(inGame(cells[i]))
        void voice.say([...intro, asked(syl)], { signal }); intro = ['say_looking'] // so the ear button repeats this sound
        for (;;) {
          const tap = await board.tap(); check()
          if (tap === i) break
          if (marked.has(tap)) continue
          go.miss(); board.shake(tap); void voice.say(['say_chose', soundOf(cells[tap]), 'say_looking', asked(syl)], { signal })
        }
        marked.add(i); board.mark(i); voice.chime(marked.size - 2); go.pass(); await say([syl]); won = wonLine(marked)
      }
      board.win(won); voice.chime(5); world.pose('cheer'); await say(['bingo_win']); await wait(700)
    } else if (game === 'bridge') {
      const rounds = bridgeRounds(progress.done), pic = bridgePicture(rounds.length); let intro = ['game_bridge']
      for (const [n, r] of rounds.entries()) {
        const go = attempt(r.alike ? `pair_${PAIRS.find(p => p.includes(r.target) && r.pair.every(x => p.includes(x)))!.join('')}` : inGame(r.target)), ask = ['say_find_letter', asked(nameOf(r.target))]; void voice.say([...intro, ...ask], { signal }); intro = []
        await screen.choose(r.pair, r.target, '', signal, { right: () => { voice.chime(n); pic.step(n + 1); return voice.say([nameOf(r.target)], { signal }) }, wrong: x => { go.miss(); void voice.say([nameOf(x), ...ask], { signal }) } }, { scene: pic.element }); check()
        go.pass()
      }
      await say(['bridge_win'])
    } else {
      const pic = candlesPicture(); let intro = ['game_candles']
      for (const [n, r] of candleRounds(progress.done).entries()) {
        void voice.say([...intro, 'say_looking', asked(r.line, r.target)], { signal }); intro = []
        await screen.choose(r.options.map(o => o.text), r.target, '', signal, { right: () => { voice.chime(n); pic.light(n + 1); return voice.say([{ id: r.line, text: r.target }], { signal }) }, wrong: x => void voice.say(['say_chose', { id: r.options.find(o => o.text === x)!.line, text: x }, 'say_looking', asked(r.line, r.target)], { signal }) }, { scene: pic.element }); check()
      }
      await say(['candles_win']); await wait(500)
    }
    return true
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e } finally { strike(); screen.activity(null) }
}
export const plainWord = (id: string) => { const w = ALL_WORDS.find(x => x.id === id); return w ? w.text : strip(id) }
