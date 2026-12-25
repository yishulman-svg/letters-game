// Test helper for the development server only: plays a lesson through real page events.
import { smooth, STROKES } from '/src/activities/strokes.ts'
import { THINGS } from '/src/activities/plan.ts'
import { clusters } from '/src/learning/hebrew.ts'
const sleep = ms => new Promise(r => setTimeout(r, ms))
const until = async (f, ms = 40000) => { for (let t = 0; t < ms; t += 50) { const v = f(); if (v) return v; await sleep(50) } throw new Error('timeout: ' + f) }
const send = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, isPrimary: true, bubbles: true, button: 0 }))
const step = () => [...document.querySelectorAll('.step')].findIndex(s => s.classList.contains('now'))
const say = () => document.querySelector('#note').textContent
export const go = async id => { const { PLACES } = await import('/src/world/map.ts'); dev.goTo(PLACES.find(p => p.id === id).stand); for (let i = 0; i < 40 && step() < 0; i++) { dev.skip(0.5); await sleep(5) } }
export async function trace(id, rounds = 2) {
  for (let n = 0; n < rounds; n++) {
    const cv = await until(() => document.querySelector('.card.trace canvas:not(.won)')), r = cv.getBoundingClientRect()
    await sleep(150)
    for (const s of STROKES[id].map(smooth)) {
      const at = p => [r.left + (p[0] + 6) / 112 * r.width, r.top + (p[1] + 6) / 112 * r.height]
      send(cv, 'pointerdown', ...at(s[0])); for (const p of s) { send(cv, 'pointermove', ...at(p)); await sleep(4) } send(cv, 'pointerup', ...at(s.at(-1)))
    }
    await until(() => cv.classList.contains('won'))
  }
}
const items = () => (dev.camera.children.at(-1)?.children ?? []).filter(o => o.userData.thing)
export const huntReady = () => until(() => step() === 2 && items().length === 6 && items().filter(o => o.scale.x > 0.2 && o.position.z < -1).length >= 3)
export function pick(thing) { const v = items().find(o => o.userData.thing === thing).getWorldPosition(dev.camera.position.clone()).project(dev.camera); send(document.querySelector('#scene'), 'pointerdown', (v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight) }
export const right = id => THINGS.filter(t => t.letter === id).map(t => t.id)
export const wrong = id => items().map(o => o.userData.thing).find(x => !right(id).includes(x))
export async function hunt(id) { await huntReady(); for (const t of right(id)) { pick(t); await sleep(250) } }
export const syllable = async id => { const b = await until(() => step() === 3 && [...document.querySelectorAll('.tile')].find(t => t.textContent === id)); const n = document.querySelectorAll('.tile').length; b.click(); return n }
export async function word(text) { await until(() => document.querySelectorAll('.slot').length === clusters(text).length && !document.querySelector('.slot.big, .slot.full')); for (const c of clusters(text)) { [...document.querySelectorAll('.tile:not(:disabled)')].find(t => t.textContent === c).click(); await sleep(150) } }
export const over = () => until(() => step() < 0 && document.querySelector('.steps').hidden)
export { step, say, sleep, until, items }

/** Look at a place: all colour back, she stands there. low = the camera of a lesson */
export async function look(id) { const { PLACES } = await import('/src/world/map.ts'); const p = PLACES.find(q => q.id === id); dev.her.position.set(p.stand[0], 0, p.stand[1]); dev.skip(3) }
/** Put the finished letters straight into storage, then reload. */
export const pretend = letters => localStorage.setItem('letters-game', JSON.stringify({ v: 1, done: [...letters], items: {} }))

/** Plays whole lessons one after another without waiting for speech. Results in window.LOG. */
export async function playAll(ids) {
  const { wordsToBuild, FINALS } = await import('/src/activities/plan.ts'), { PLACES } = await import('/src/world/map.ts'), { LINES } = await import('/src/content/lines.ts')
  const known = new Set(LINES.map(l => l.id)), LOG = window.LOG = [], spoken = window.SPOKEN = new Set(), real = dev.voice.say
  dev.voice.say = async (lines, o) => { for (const l of lines) { spoken.add(l); if (!known.has(l)) LOG.push('NO LINE ' + l) } if (o?.at) { await sleep(700); o.at[1]() } await sleep(40) }
  try {
    for (const id of ids) {
      const p = PLACES.find(q => q.id === id), before = [...dev.done], t0 = performance.now(); let at = 'walk'
      try {
        dev.her.position.set(p.stand[0], 0, p.stand[1] + 2); dev.goTo(p.stand); await until(() => step() >= 0, 15000)
        at = 'trace'; await trace(id); if (FINALS[id]) { at = 'final'; await trace(FINALS[id].shape, 1) }
        at = 'hunt'; await hunt(id); if (id !== 'ץ') { at = 'syllable'; await syllable(id) } else await until(() => step() === 3)
        at = 'words'; const words = wordsToBuild(before, id, dev.progress.items, new Date().toISOString().slice(0, 10)).map(w => w.text); for (const w of words) await word(w)
        at = 'end'; await over(); await until(() => dev.done.includes(id), 3000)
        LOG.push(`${id} ok ${Math.round((performance.now() - t0) / 1000)}s ${words.join(' ')}`)
      } catch (e) { LOG.push(`${id} FAILED at ${at}: ${e.message}`); document.querySelectorAll('.bar .round')[2].click(); await sleep(800) }
    }
  } finally { dev.voice.say = real; LOG.push('END') }
}
