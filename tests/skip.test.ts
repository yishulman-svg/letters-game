import { describe, expect, it } from 'vitest'
import { craft, Left, type Setting } from '../src/activities/craft'
import { DOING, STALLS } from '../src/numbers/content'
import { stallPicture } from '../src/numbers/pictures'

/** A lesson without a screen: every line lasts for a second, unless it is hushed. */
const lesson = () => {
  let press: (() => void) | null = null, stop: (() => void) | null = null; const said: string[] = [], out = new AbortController()
  const voice = { say: (ids: string[]) => new Promise<void>(r => { said.push(...ids); const t = setTimeout(r, 1000); stop = () => { clearTimeout(t); r() } }), hush: () => stop?.() }
  const tools = craft({ voice, screen: { skip: (f: (() => void) | null) => { press = f } }, world: { ticks: new Set() }, progress: { items: {} }, signal: out.signal, save() {}, at: [0, 0] } as unknown as Setting)
  return { ...tools, said, out, press: () => press?.(), get offered() { return !!press } }
}
const soon = async (p: Promise<unknown>) => { const t = performance.now(); await p; expect(performance.now() - t).toBeLessThan(400) }

describe('going on without an explanation', () => {
  it('ends it at once, and still brings everything to its last place', async () => {
    const l = lesson(); let moved = 0
    await soon((async () => { const p = l.explain(async () => { for (let i = 0; i < 9; i++) { moved++; await l.say([`num_${i}`]); await l.wait(500) } }); expect(l.offered).toBe(true); l.press(); await p })())
    expect(moved).toBe(9); expect(l.said).toEqual(['num_0']); expect(l.offered).toBe(false); expect(l.skipped()).toBe(false)
  })
  it('speaks again after it', async () => { const l = lesson(), p = l.explain(() => l.say(['a'])); l.press(); await p; void l.say(['b']); expect(l.said).toEqual(['a', 'b']) })
  it('after a right answer the exercise is read out, and whoever has heard enough goes straight on', async () => {
    const l = lesson(); let said = false
    await soon((async () => { const p = l.recap(async () => { await l.say(['num_7', 'op_plus', 'num_2']); await l.wait(350); said = true }); expect(l.offered).toBe(true); l.press(); await p })())
    expect(said).toBe(true); expect(l.offered).toBe(false); void l.say(['next']); expect(l.said.at(-1)).toBe('next')
  })
  it('stops a story, and nothing of it appears later', async () => {
    const l = lesson(); let late = false
    await soon((async () => { const p = l.scene(async t => { void t.wait(50).then(() => { late = true }, () => {}); await t.say(['tale']); await t.wait(900); late = true }); l.press(); await p })())
    await new Promise(r => setTimeout(r, 90)); expect(late).toBe(false)
  })
  it('leaving during a story still leaves the lesson', async () => { const l = lesson(), p = l.scene(t => t.wait(900)); l.out.abort(); await expect(p).rejects.toBeInstanceOf(Left) })
})

describe('the signs of the stalls', () => {
  it('each shows a picture and says what is done there', () => { for (const s of STALLS) { expect(stallPicture(s)).toMatch(/^<svg xmlns.*<\/svg>$/); expect(s.name).toMatch(/לִסְפֹּר|חִבּוּר|חִסּוּר|יוֹתֵר/) } })
  it('have one colour for each action', () => { for (const s of STALLS) { const k = s.tales.map(t => t.task.kind); expect(s.tint, s.id).toBe(new Set(k).size > 1 ? DOING.both : DOING[k[0] as keyof typeof DOING]) } })
})
