import { describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { craft, Left, type Actor, type Setting } from '../src/activities/craft'
import { emptyProgress } from '../src/learning/store'
import { again, Later, within } from '../src/world/fetching'

const setting = (load: () => Promise<Actor>, signal: AbortSignal, over: Partial<Setting> = {}): Setting => ({ world: { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), ticks: new Set(), load, pose() {}, gabiAt() {}, async walk() {} }, voice: {} as Setting['voice'], screen: {} as Setting['screen'], progress: emptyProgress(), save() {}, signal, at: [0, 0], ...over })
describe('leaving and loading', () => {
  it('leaving stops waiting for a figure, and a late answer changes nothing', async () => {
    let arrive!: (a: Actor) => void; const stop = new AbortController(), s = setting(() => new Promise(r => { arrive = r }), stop.signal), acted = vi.fn()
    const waiting = craft(s).person('ahuva', 0, 0); stop.abort(); await expect(waiting).rejects.toBeInstanceOf(Left)
    arrive({ object: new THREE.Object3D(), act: acted, update() {} }); await new Promise(r => setTimeout(r)); expect(acted).not.toHaveBeenCalled(); expect(s.world.scene.children).toHaveLength(0); expect(s.world.ticks.size).toBe(0)
  })
  it('gives up on an answer that never comes', async () => { await expect(within(10, () => new Promise(() => {}))).rejects.toThrow('too long'); expect(await within(50, async () => 3)).toBe(3) })
  it('really ends a download that is given up, so the next try asks again', async () => {
    let asked = 0; const ended: boolean[] = [], slow = (s: AbortSignal) => new Promise<number>((_, no) => { asked++; s.addEventListener('abort', () => { ended.push(true); no(s.reason) }) })
    await expect(again(() => within(10, slow), [0, 1])).rejects.toThrow('too long'); expect(asked).toBe(2); expect(ended).toEqual([true, true])
    expect(await again(async () => { if (asked++ < 3) throw new Error('no'); return 'here' }, [0, 1, 1])).toBe('here')
  })
  it('fetches a missing part again, and says when it did not come', async () => {
    const quiet = vi.spyOn(console, 'warn').mockImplementation(() => {}); let n = 0, works = false
    const part = new Later(async () => { n++; if (!works) throw new Error('503') }, [0, 1, 1]); expect(part.state).toBe('loading')
    const [a, b] = await Promise.all([part.get(), part.get()]); expect([a, b, n, part.state]).toEqual([false, false, 3, 'failed'])
    works = true; expect(await part.get()).toBe(true); expect(await part.get()).toBe(true); expect([n, part.state]).toEqual([4, 'ready']); quiet.mockRestore()
  })
})
describe('mistakes', () => {
  it('the first one is kept at once and counted once; success only without any', () => {
    const save = vi.fn(), s = setting(async () => { throw 0 }, new AbortController().signal, { save }), { attempt } = craft(s), known = (id: string) => { s.progress.items[id] = { id, days: 2, last: '2026-01-01', due: '2026-01-03' } }
    known('word_ba'); const a = attempt('word_ba'); a.miss(); expect(s.progress.items.word_ba.days).toBe(0); expect(save).toHaveBeenCalledTimes(1); a.miss(); expect(save).toHaveBeenCalledTimes(1); expect(a.pass()).toBe(false); expect(s.progress.items.word_ba.days).toBe(0)
    known('kא'); expect(attempt('kא').pass()).toBe(true); expect(s.progress.items.kא.days).toBe(3)
  })
})
