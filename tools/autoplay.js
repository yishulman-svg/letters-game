// Test helper for the development server only: plays a lesson through real page events.
import { smooth, strokesOf } from '/src/activities/strokes.ts'
import { pieceSound, THINGS } from '/src/activities/plan.ts'
import { clusters, strip } from '/src/learning/hebrew.ts'
import { SIGNS, soundOfWear, wear } from '/src/content/vowels.ts'
const V = [['\u05B8', 'a'], ['\u05B4', 'i'], ['\u05B5', 'e'], ['\u05D5\u05B9', 'o'], ['\u05D5\u05BC', 'u']], soundIs = (t, line) => { const n = t.normalize('NFD'), v = V.find(([m]) => n.slice(1).includes(m)); return !!v && soundOfWear(n[0], v[1]) === line }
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
    for (const s of strokesOf(id).map(smooth)) {
      const at = p => [r.left + (p[0] + 6) / 112 * r.width, r.top + (p[1] + 6) / 112 * r.height]
      send(cv, 'pointerdown', ...at(s[0])); for (const p of s) { send(cv, 'pointermove', ...at(p)); await sleep(4) } send(cv, 'pointerup', ...at(s.at(-1))); await sleep(30)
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
/** Build whatever word is on the card: its pieces are read from the game's own record of shown words. */
export async function anyWord(script = false) {
  const { WORDS } = await import('/src/content/words.ts'), { VOWEL_WORDS } = await import('/src/content/vowels.ts')
  await until(() => document.querySelectorAll('.slot').length && !document.querySelector('.slot.big, .slot.full') && (dev.progress.recent.at(-1) !== window.LASTWORD))
  const id = window.LASTWORD = dev.progress.recent.at(-1), text = [...WORDS, ...VOWEL_WORDS].find(w => w.id === id).text
  for (const c of script ? [...strip(text)] : clusters(text)) { [...document.querySelectorAll('.tile:not(:disabled):not(.used)')].find(t => t.textContent === c).click(); await sleep(150) }
  return text
}
/** Answer an open choice, one wrong try first when `slip`. */
async function choose(target, slip) {
  await until(() => document.querySelector('.slot.big.next') && document.querySelectorAll('.tile:not(:disabled)').length === 3)
  await sleep(120); const tiles = [...document.querySelectorAll('.tile')], good = tiles.find(t => target(t.textContent))
  if (slip) { tiles.find(t => t !== good).click(); await sleep(100) } good.click(); await until(() => !document.contains(good) || good.classList.contains('used')); await until(() => !document.contains(good) || step() < 0, 4000).catch(() => {})
}
/** Plays marks ('kamatz') and handwritten letters ('א') from the chooser. Results in window.LOG. */
export async function playExtra(ids) {
  const { LINES } = await import('/src/content/lines.ts'), { MARKS } = await import('/src/content/vowels.ts'), { FINALS } = await import('/src/activities/plan.ts')
  const known = new Set(LINES.map(l => l.id)), LOG = window.LOG = [], real = dev.voice.say; let asked = []
  dev.voice.say = async ls => { const lines = ls.map(l => l.id ?? l); asked = lines; for (const l of lines) if (!known.has(l)) LOG.push('NO LINE ' + l); await sleep(40) }
  const map = () => document.querySelectorAll('.bar .round')[1], exit = () => document.querySelectorAll('.bar .round')[2]
  try {
    for (const id of ids) {
      const mark = MARKS.find(m => m.id === id); let at = 'open'; const words = []
      try {
        if (!document.querySelector('.card.map')) { map().click(); await sleep(100) }
        document.querySelector(mark ? '.tab.vowels' : '.tab.script').click(); await sleep(100)
        const stops = [...document.querySelectorAll('.stop')]; (mark ? stops[MARKS.indexOf(mark)] : stops.find(b => b.textContent === id)).click(); await until(() => step() >= 0, 5000)
        if (mark) {
          at = 'hunt'; for (let n = 0; n < 4; n++) { at = `hunt ${n}`; await until(() => asked[0]?.startsWith('say_looking') && document.querySelector('.slot.big.next') && document.querySelectorAll('.tile:not(:disabled)').length === 3); const want = asked[1]; await choose(t => pieceSound(t) === want, n === 0) }
          at = 'words'; words.push(await anyWord(), await anyWord())
        } else {
          at = 'trace'; await trace('k' + id); const f = id === 'צ' ? 'ץ' : FINALS[id]?.shape; if (f) { at = 'final'; await trace('k' + f, 1) }
          at = 'print to script'; await choose(t => t === id, true); at = 'script to print'; await choose(t => t === id, false)
          at = 'word'; words.push(await anyWord(true))
        }
        at = 'end'; await until(() => document.querySelector('.card.map'), 20000); LOG.push(`${id} ok ${words.join(' ')} ${dev.progress.more.at(-1)}`)
      } catch (e) { LOG.push(`${id} FAILED at ${at}: ${e.message}`); exit().click(); await sleep(900) }
    }
  } finally { dev.voice.say = real; LOG.push('END') }
}
export const over = () => until(() => step() < 0 && document.querySelector('.steps').hidden)
export { step, say, sleep, until, items }

/** Look at a place: all colour back, she stands there. low = the camera of a lesson */
export async function look(id) { const { PLACES } = await import('/src/world/map.ts'); const p = PLACES.find(q => q.id === id); dev.her.position.set(p.stand[0], 0, p.stand[1]); dev.skip(3) }
/** Put the finished letters straight into storage, then reload. */
export const pretend = letters => localStorage.setItem('letters-game', JSON.stringify({ v: 1, done: [...letters], items: {} }))

/** Plays whole lessons one after another without waiting for speech. Results in window.LOG. */
export async function playAll(ids, level = 2) {
  dev.progress.level = level
  const { FINALS } = await import('/src/activities/plan.ts'), { PLACES } = await import('/src/world/map.ts'), { LINES } = await import('/src/content/lines.ts')
  const known = new Set(LINES.map(l => l.id)), LOG = window.LOG = [], spoken = window.SPOKEN = new Set(), real = dev.voice.say
  const { soundOf } = await import('/src/activities/plan.ts'); let heard = []
  dev.voice.say = async (ls, o) => { const lines = ls.map(l => l.id ?? l); heard = lines; for (const l of lines) { spoken.add(l); if (!known.has(l)) LOG.push('NO LINE ' + l) } if (o?.at) { await sleep(700); o.at[1]() } await sleep(40) }
  try {
    for (const id of ids) {
      const p = PLACES.find(q => q.id === id), t0 = performance.now(); let at = 'walk'
      try {
        dev.her.position.set(p.stand[0], 0, p.stand[1] + 2); dev.goTo(p.stand); await until(() => step() >= 0, 15000)
        if (level === 4) {
          const l = id === 'ץ' ? 'צ' : id, f = l === 'צ' ? 'ץ' : FINALS[l]?.shape; at = 'script'; await trace('k' + l); if (f) await trace('k' + f, 1)
          at = 'match'; await choose(t => t === l, true); await choose(t => t === l, false); at = 'words'; const ws = [await anyWord(true), await anyWord(true)]
          at = 'end'; await over(); LOG.push(`${id} ok ${ws.join(' ')}`); continue
        }
        at = 'trace'; await trace(id, level === 3 ? 1 : 2); if (FINALS[id] && level < 3) { at = 'final'; await trace(FINALS[id].shape, 1) }
        at = 'hunt'; await hunt(id); at = 'syllable'; const words = []
        // Level 3 asks for vowel marks: by sound, by name, and at the end inside a word.
        const named = async () => { await until(() => /^say_(looking|where)/.test(heard[0] ?? '') && document.querySelector('.slot.big.next')); const said = heard; heard = []; await sleep(80); const has = t => said[0].startsWith('say_looking') ? soundOfWear(id, SIGNS.filter(s => !s.id.startsWith('chataf')).find(s => t === wear(id, s.sign))?.sound ?? '') === said[1] : said[0] === 'say_where' ? t === wear(id, SIGNS.find(s => `with_${s.id}` === said[2]).sign) : said[0] === 'say_where_shva' ? /\u05B0/.test(t.normalize('NFD')) : /[\u05B1-\u05B3]/.test(t.normalize('NFD')); [...document.querySelectorAll('.tile')].find(t => has(t.textContent)).click(); await sleep(1600) }
        if (id !== 'ץ' && level === 3) for (let n = 0; n < 4; n++) { at = `mark ${n}`; await named() }
        else if (id !== 'ץ') for (let n = 0; n < [0, 3, 1][level]; n++) { at = `syllable ${n}`; await until(() => heard[0]?.startsWith('say_looking') && document.querySelector('.slot.big.next')); const want = heard[1]; heard = []; await sleep(80); const t = [...document.querySelectorAll('.tile')].find(t => soundOf(t.textContent) === want); t.click(); await sleep(1600) }
        at = 'words'; for (let n = 0; n < level; n++) words.push(await anyWord())
        if (level === 3) { at = 'mark in a word'; await named() }
        at = 'end'; await over(); await until(() => dev.done.includes(id), 3000)
        LOG.push(`${id} ok ${Math.round((performance.now() - t0) / 1000)}s ${words.join(' ')}`)
      } catch (e) { LOG.push(`${id} FAILED at ${at}: ${e.message}`); document.querySelectorAll('.bar .round')[2].click(); await sleep(800) }
    }
  } finally { dev.voice.say = real; LOG.push('END') }
}

/** One picture with many views: each place seen from the given directions (in quarter turns). */
export async function sheet(ids, turns, cols = 6) {
  const { PLACES } = await import('/src/world/map.ts'), W = 330, H = 225, out = document.createElement('canvas'), shots = ids.flatMap(id => turns.map(t => [id, t])), x = out.getContext('2d')
  out.width = W * cols; out.height = H * Math.ceil(shots.length / cols); out.id = 'sheet'; out.style.cssText = 'position:fixed;inset:0;z-index:99;width:100%;background:#fff'
  document.querySelector('#sheet')?.remove(); const was = dev.done.slice(); dev.done.push(...PLACES.map(p => p.id))
  for (const [i, [id, t]] of shots.entries()) {
    const p = typeof id === 'string' ? PLACES.find(q => q.id === id).stand : id; dev.her.position.set(p[0], 0, p[1]); dev.view.yaw = t * Math.PI / 2; dev.skip(1.6)
    x.drawImage(dev.renderer.domElement, i % cols * W, Math.floor(i / cols) * H, W - 3, H - 3); x.fillStyle = '#c00'; x.font = '16px sans-serif'; x.fillText(`${id} ${t}`, i % cols * W + 40, Math.floor(i / cols) * H + 18); await sleep(0)
  }
  dev.done.splice(0, dev.done.length, ...was); document.body.append(out)
}

/** Plays the four games. With `slip`, the first answer in each is wrong. Results in window.LOG. */
export async function playGames(ids = ['envelopes', 'bingo', 'bridge', 'candles'], slip = true) {
  const { LINES } = await import('/src/content/lines.ts'), { WORDS } = await import('/src/content/words.ts'), { VOWEL_WORDS } = await import('/src/content/vowels.ts'), { soundOf } = await import('/src/activities/plan.ts')
  const { KEYS } = await import('/src/content/keys.ts'), known = new Map(LINES.map(l => [l.id, l.text])), LOG = window.LOG = [], real = dev.voice.say; let asked = []
  dev.voice.say = async ls => { const lines = ls.map(l => l.id ?? l); asked = lines; for (const l of lines) if (!known.has(l)) LOG.push('NO LINE ' + l); await sleep(40) }
  try {
    for (const [n, id] of ids.entries()) {
      let turns = 0, at = 'open'
      try {
        if (!document.querySelector('.card.map')) { document.querySelectorAll('.bar .round')[1].click(); await sleep(100) }
        document.querySelector('.tab.games').click(); await sleep(100); document.querySelectorAll('.play')[['envelopes', 'bingo', 'bridge', 'candles'].indexOf(id)].click()
        at = 'play'; let last = null, wrong = slip
        for (const t0 = performance.now(); performance.now() - t0 < 40000;) {
          await sleep(60)
          if (turns && document.querySelector('.card.map')) break
          const card = document.querySelector('.card.game, .card.bingo'), line = asked.at(-1); if (!card || card.hidden) continue
          const tiles = [...card.querySelectorAll('.tile:not(:disabled):not(.used), .cell:not(:disabled)')]; if (!tiles.length || tiles.every(t => t === last) || card.querySelector('.won')) continue
          const want = id === 'bridge' ? (line === 'name_mem_sofit' ? 'ם' : Object.entries(KEYS).find(([, k]) => `name_${k}` === line)?.[0]) : known.get(line)
          const good = tiles.find(t => t.textContent === want || (id === 'candles' && soundIs(t.textContent, line)) || (id === 'bingo' && line?.startsWith('syl_') && soundOf(t.textContent[0]) === line)); if (!good || good === last) continue
          if (wrong) { wrong = false; tiles.find(t => t !== good).click(); await sleep(120); continue }
          last = good; good.click(); turns++; asked = []
        }
        LOG.push(`${id} ${document.querySelector('.card.map') ? 'ok' : 'NOT FINISHED'} after ${turns}`)
      } catch (e) { LOG.push(`${id} FAILED at ${at}: ${e.message}`) }
    }
  } finally { dev.voice.say = real; LOG.push('END') }
}
