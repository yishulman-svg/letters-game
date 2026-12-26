import { asked, type Line } from '../audio/voice'
import { LETTERS } from '../content/letters'
import { VOWEL_WORDS } from '../content/vowels'
import { WORDS } from '../content/words'
import { pickChoices } from '../learning/choices'
import { warmUp } from '../learning/journey'
import { isMastered } from '../learning/mastery'
import { answerOf, options, question, solved, taskOf, written } from '../numbers/plan'
import { envelopesPicture } from '../ui/pictures'
import { craft, Left, type Setting } from './craft'
import { nameOf, wordChoices } from './games'

const ALL = [...WORDS, ...VOWEL_WORDS], LETTER_IDS = LETTERS.map(l => l.id)
/** A short warm-up: words, letters and exercises whose day has come, mixed. */
export async function playWarmUp(l: Setting): Promise<boolean> {
  const { screen, voice, signal, world, progress } = l, { check, say, wait, bravo, attempt, strike, today } = craft(l)
  try {
    world.pose('idle'); screen.activity('hunt', ['hunt']); screen.tint('#ff8a1f'); const pic = envelopesPicture()
    const mine = () => Object.values(progress.items).filter(i => /^(word_|game_|n_\d+[+-])/.test(i.id)), count = () => { const all = mine(), m = all.filter(isMastered).length; pic.count(all.length - m, m) }; count()
    let intro: Line[] = ['trip_warm']
    for (const a of warmUp(progress.items, today)) {
      const go = attempt(a.item), post = (tile: HTMLElement) => { voice.chime(2); go.pass(); pic.post(tile, isMastered(progress.items[a.item])); setTimeout(count, 700) }
      if (a.kind === 'word') {
        const w = ALL.find(w => w.id === a.id); if (!w) continue
        const choices = wordChoices(w), line = `word_${w.id}`; void voice.say([...intro, asked(line)], { signal }); intro = []
        await screen.choose(choices.map(o => o.text), w.text, '', signal, { right: t => { post(t); return voice.say([line], { signal }) }, wrong: x => { go.miss(); void voice.say([`word_${choices.find(o => o.text === x)!.id}`, 'say_again', asked(line)], { signal }) } }, { scene: pic.element, tiles: 'words' })
      } else if (a.kind === 'letter') {
        const ask = ['say_find_letter', asked(nameOf(a.id))]; void voice.say([...intro, ...ask], { signal }); intro = []
        await screen.choose(pickChoices({ target: a.id, known: progress.done, count: 3, kind: 'sound', solid: [] }).filter(x => LETTER_IDS.includes(x)), a.id, '', signal, { right: t => { post(t); return voice.say([nameOf(a.id)], { signal }) }, wrong: x => { go.miss(); void voice.say([nameOf(x), ...ask], { signal }) } }, { scene: pic.element })
      } else {
        const { draw } = await import('../numbers/card'); check(); const t = taskOf(a.id)!, hint = document.createElement('div'), right = String(answerOf(t)), scene = document.createElement('div'), q = question(t).map((x): Line => typeof x === 'string' ? x : asked(x.id, x.text)); scene.className = 'sumgame'; scene.innerHTML = `<div class="eq" dir="ltr">${written(t)} = <span class="answer">?</span></div>`; scene.prepend(pic.element); hint.className = 'picture'; hint.hidden = true; scene.append(hint)
        void voice.say([...intro, ...q], { signal }); intro = []
        await screen.choose(options(t, 3).sort((x, y) => x - y).map(String), right, '', signal, { right: tile => { const e = scene.querySelector('.answer')!; e.textContent = right; e.classList.add('full'); post(tile); return bravo(() => say(solved(t))) }, wrong: () => { go.miss(); hint.hidden = false; hint.innerHTML = draw(t, true); void voice.say(['say_n_look', ...q], { signal }) } }, { scene, tiles: 'words sums' })
      }
      check()
    }
    await say(['yes_1']); await wait(300); return true
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e } finally { strike(); screen.activity(null) }
}
