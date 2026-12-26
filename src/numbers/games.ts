import { asked, type Line } from '../audio/voice'
import { inkOn } from '../ui/tone'
import { craft, Left, type Setting } from '../activities/craft'
import { wonLine } from '../activities/games'
import { isMastered } from '../learning/mastery'
import { envelopesPicture } from '../ui/pictures'
import type { Step } from '../ui/screen'
import { Builder } from '../world/gate'
import { stoneAt } from '../world/stones'
import { draw, SumCard } from './card'
import type { Task } from './content'
import { answerOf, itemOf, options, question, solved, spoken, written } from './plan'
import { bingoTasks, envelopeTasks, journey, sorted, spin, wheelFor } from './rounds'

export const NUMBER_GAMES = ['track', 'nbingo', 'nenvelopes'] as const
export type NumberGame = typeof NUMBER_GAMES[number]
export const isNumberGame = (id: string): id is NumberGame => (NUMBER_GAMES as readonly string[]).includes(id)
const ONE: Step[] = ['solve']
/** The question again, so that the ear button repeats all of it. */
const ask = (t: Task): Line[] => question(t).map(x => typeof x === 'string' ? x : asked(x.id, x.text))
const box = (cls: string, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e }
const sum = (t: Task) => `<div class="eq" dir="ltr">${written(t)} = <span class="answer">?</span></div>`

// ---- the wheel
const COLOURS = ['#d0286a', '#ff8a1f', '#f2b705', '#19b56b', '#19a3dd', '#7c4dff']
/** A round wheel with a number in each part. A tap turns it, and it stops at `stop`. */
function wheel(card: HTMLElement, numbers: number[], stop: number, signal: AbortSignal, tick: () => void): Promise<void> {
  const step = 360 / numbers.length, at = (deg: number, r: number) => [50 + Math.sin(deg * Math.PI / 180) * r, 50 - Math.cos(deg * Math.PI / 180) * r].map(x => x.toFixed(2)).join(' ')
  const parts = numbers.map((n, i) => { const c = COLOURS[i % 6]; return (numbers.length === 1 ? `<circle cx="50" cy="50" r="46" fill="${c}"/>` : `<path d="M50 50L${at((i - 0.5) * step, 46)}A46 46 0 ${step > 180 ? 1 : 0} 1 ${at((i + 0.5) * step, 46)}z" fill="${c}"/>`) + `<text x="50" y="26" transform="rotate(${i * step} 50 50)" text-anchor="middle" font-size="19" font-weight="700" fill="${inkOn(c)}" font-family="Rubik"${n === 6 || n === 9 ? ' text-decoration="underline"' : ''}>${n}</text>` }).join('')
  const b = document.createElement('button'); b.type = 'button'; b.className = 'spinner'; b.setAttribute('aria-label', 'לסובב את הגלגל')
  b.innerHTML = `<svg viewBox="-3 -7 106 110" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#fff"/><g class="turning">${parts}</g><circle cx="50" cy="50" r="9" fill="#fff"/><path d="M42 -6h16l-8 14z" fill="#2b2140"/></svg>`; card.append(b)
  return new Promise(done => {
    signal.addEventListener('abort', () => done(), { once: true })
    b.onclick = () => {
      b.onclick = null; b.classList.add('going'); const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ms = calm ? 0 : 1700
      b.querySelector<SVGGElement>('.turning')!.style.transform = `rotate(${(calm ? 0 : 1080) - numbers.indexOf(stop) * step}deg)`
      for (const t of calm ? [0] : [0, 180, 380, 620, 920, 1300]) setTimeout(() => { if (!signal.aborted) tick() }, t)
      setTimeout(done, ms + 650)
    }
  })
}

/** Plays one number game to its end. Nothing is timed, and nothing is lost by a wrong answer. */
export async function playNumberGame(setting: Setting, game: NumberGame): Promise<boolean> {
  const { screen, voice, signal, world, progress } = setting, { add, every, check, say, explain, recap, skipped, wait, attempt, strike, today } = craft(setting), level = progress.numbers
  const answer = (n: number) => { if (import.meta.env.DEV) Object.assign(window, { ANSWER: n }) }
  try {
    world.pose('idle'); screen.activity('solve', ONE); screen.tint('#7c4dff')
    if (game === 'track') {
      const { from, to } = journey(level); let n = from, intro: Line[] = ['game_track']
      const go = async (k: number) => { const [x, z] = stoneAt(k); world.gabiAt([x - 1.25, z - 1.1]); await world.walk([x, z], signal); check() }
      const k = new Builder(); k.cyl('gold', 0.05, 0.07, 2.3, [0, 1.15, 0]); k.ball('gold', 0.11, [0, 2.35, 0]); k.box('pink', [0.95, 0.6, 0.05], [0.5, 1.98, 0], [0, 0, 0], 0.02); k.ball('yellow', 0.15, [0.5, 1.98, 0.02], [1, 1, 0.4])
      const flag = k.bake('flag', { always: true }), [fx, fz] = stoneAt(to); flag.position.set(fx + 0.1, 0, fz - 0.75); add(flag)
      every((_, t) => { flag.rotation.y = Math.sin(t * 1.8) * 0.16 })
      await go(n)
      while (n < to) {
        const left = to - n, numbers = wheelFor(level, left), step = spin(numbers, left), t: Task = { kind: 'add', a: n, b: step }, right = answerOf(t), tried = attempt(itemOf(t))
        const card = screen.open('sums high wheel'); card.append(box('way', `<bdi dir="ltr"><b>${n}</b><i><u style="width:${(n - from) / (to - from) * 100}%"></u></i><b>${to}</b></bdi>`))
        void voice.say([...intro, 'say_n_spin'], { signal }); intro = []
        await wheel(card, numbers, step, signal, () => voice.chime(1)); check()
        const c = new SumCard(screen, signal, 'high'); c.exercise(t); c.choices(options(t, 3)); answer(right)
        const lines: Line[] = ['say_n_land', ...ask(t)]; void voice.say(lines, { signal }); let reached = n
        /** Counting on from where she stands, one stone after another. Ten is one long step. If she skips it she stays where she is, and goes on from there later. */
        const walk = async () => { if (step === 10) { if (skipped()) return; await go(reached = right); await say(spoken(right)) } else for (let i = reached + 1; i <= right; i++) { if (skipped()) return; await go(i); reached = i; if (skipped()) return; voice.chime(Math.min(5, i - n - 1)); await say(spoken(i)) } }
        for (;;) {
          const got = await c.next().catch(() => { throw new Left() }); check(); if (got === right) break
          if (typeof got !== 'number') continue
          tried.miss(); c.wrong(got); voice.hush(); await explain(async () => { await say(['say_n_together']); if (reached < right) await walk() }); void voice.say(lines, { signal })
        }
        voice.hush(); c.right(right); voice.chime(4); tried.pass()
        await recap(async () => { if (reached < right) await walk(); await say(solved(t)) }); if (reached < right) await go(right); n = right
        if (n % 10 === 0 && n < to) { world.pose('cheer'); await say(['track_ten']); world.pose('idle') }
        await wait(250)
      }
      screen.clear(); world.pose('cheer'); voice.chime(5); await say(['track_win']); await wait(600)
    } else if (game === 'nbingo') {
      const ts = bingoTasks(level), cells = [...ts.slice(0, 4), null, ...ts.slice(4)], marked = new Set([4]), head = box('asked'), board = screen.board(cells.map(t => t ? String(answerOf(t)) : ''), signal, head)
      let intro: Line[] = ['game_nbingo'], won: number[] | null = null
      while (!won) {
        const left = cells.map((_, i) => i).filter(i => !marked.has(i)), i = left[Math.floor(Math.random() * left.length)], t = cells[i]!, go = attempt(itemOf(t)); let helped = false
        head.innerHTML = sum(t); answer(i); void voice.say([...intro, ...ask(t)], { signal }); intro = []
        for (;;) {
          const tap = await board.tap(); check()
          if (tap === i) break
          if (marked.has(tap)) continue
          go.miss(); board.shake(tap); if (!helped) { helped = true; head.append(box('picture', draw(t, Math.random() < 0.5))) }
          void voice.say(['say_n_look', ...ask(t)], { signal })
        }
        marked.add(i); board.mark(i); const a = head.querySelector('.answer')!; a.textContent = String(answerOf(t)); a.classList.add('full'); voice.chime(marked.size - 2); go.pass(); await recap(async () => { await say(solved(t)); await wait(250) }); won = wonLine(marked)
      }
      board.win(won); voice.chime(5); world.pose('cheer'); await say(['bingo_win']); await wait(700)
    } else {
      const pic = envelopesPicture(), count = () => { const c = sorted(progress.items); pic.count(c.practise, c.mastered) }; count(); let intro: Line[] = ['game_nenvelopes']
      for (const t of envelopeTasks(progress.items, level, today)) {
        const id = itemOf(t), right = answerOf(t), was = !!progress.items[id] && isMastered(progress.items[id]), go = attempt(id), scene = box('sumgame', sum(t)), hint = box('picture'); hint.hidden = true; scene.prepend(pic.element); scene.append(hint)
        answer(right); void voice.say([...intro, ...ask(t)], { signal }); intro = []
        await screen.choose(options(t, 3).sort((a, b) => a - b).map(String), String(right), '', signal, {
          right: tile => { const a = scene.querySelector('.answer')!; a.textContent = String(right); a.classList.add('full'); voice.chime(2); go.pass(); const now = isMastered(progress.items[id]); pic.post(tile, now); setTimeout(count, 700); return recap(() => say([...solved(t), ...(now && !was ? ['say_n_mastered'] : [])])) },
          wrong: () => { go.miss(); hint.hidden = false; hint.innerHTML = draw(t, Math.random() < 0.5); void voice.say(['say_n_look', ...ask(t)], { signal }) },
        }, { scene, tiles: 'words sums' }); check()
      }
      await wait(500)
    }
    return true
  } catch (e) { if (e instanceof Left || signal.aborted) return false; throw e } finally { strike(); screen.activity(null) }
}
