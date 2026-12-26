import { describe, expect, it, vi } from 'vitest'
vi.stubGlobal('document', { querySelector: () => null, createElement: () => ({}), addEventListener() {} })
vi.stubGlobal('Audio', class { pause() {} play() { return Promise.resolve() } })
const { stateOf, told } = await import('../src/ui/screen'), { Voice, vary, fileFor } = await import('../src/audio/voice'), { line } = await import('../src/numbers/card'), { craft } = await import('../src/activities/craft'), { itemName } = await import('../src/ui/parents')

describe('what is finished on the list', () => {
  it('is told for the level that is chosen, not for another one', () => {
    expect(stateOf([1], 1, false)).toBe('done'); expect(stateOf([1], 3, false)).toBe('part'); expect(stateOf([], 3, false)).toBe('open'); expect(stateOf([1, 3], 3, true)).toBe('done'); expect(stateOf([], 1, true)).toBe('next')
  })
  it('is also read aloud', () => {
    const label = 'האות א'
    expect(told({ label, state: 'done', stars: [1, 3] }, 3)).toBe('האות א, רמה 3 הושלמה'); expect(told({ label, state: 'part', stars: [1] }, 3)).toBe('האות א, הושלמה רמה 1'); expect(told({ label, state: 'part', stars: [1, 2] }, 3)).toBe('האות א, הושלמו רמות 1, 2')
    expect(told({ label, state: 'next' }, 1)).toContain('מומלץ'); expect(told({ label, state: 'open', stars: [] }, 1)).toBe(label); expect(told({ label, state: 'done' })).toBe('האות א, הושלם')
  })
})

describe('a right answer', () => {
  it('is praised at once, in changing words, before the exercise is read out', async () => {
    const said: string[] = [], seen: string[] = [], out = new AbortController()
    const tools = craft({ voice: { say: async (ids: string[]) => { said.push(...ids) }, hush() {} }, screen: { skip() {}, hooray: () => seen.push('joy') }, world: { ticks: new Set(), pose: (p: string) => seen.push(p) }, progress: { items: {} }, signal: out.signal, save() {}, at: [0, 0] } as never)
    await tools.bravo(() => tools.say(['num_7'])); expect(said).toEqual(['right_1', 'num_7']); expect(seen.slice(0, 2)).toEqual(['joy', 'cheer']); expect(seen.at(-1)).toBe('idle')
  })
  it('never hears the same words twice in a row, and only words that can be heard', () => {
    let last = ''; const all = new Set<string>()
    for (let i = 0; i < 200; i++) { const x = vary('right_1'); expect(x).not.toBe(last); expect(fileFor(x), x).toBeTruthy(); all.add(x); last = x }
    expect(all.size).toBeGreaterThanOrEqual(7); expect(vary('yes_1')).not.toBe(last)
  })
})

it('the speaker button repeats what belongs to this page', () => { const v = new Voice(() => {}), say = vi.spyOn(v, 'say').mockResolvedValue(); v.remind(['book_read']); v.repeat(); expect(say).toHaveBeenCalledWith(['book_read']) })

it('in a low window the numbers that stay on the line have room', () => {
  for (let a = 1; a <= 19; a++) for (let b = 1; b <= 9; b++) for (const kind of ['add', 'sub'] as const) {
    const end = kind === 'add' ? a + b : a - b; if (end < 0 || end > 20) continue
    const svg = line({ kind, a, b }), at = [...svg.matchAll(/<text x="([\d.]+)"([^>]*)>(\d+)</g)].filter(m => !m[2].includes('thin')).map(m => [+m[1], +m[3]]), wide = (n: number) => String(n).length * 11.4
    for (let i = 1; i < at.length; i++) expect(at[i][0] - at[i - 1][0], `${a} ${kind} ${b}`).toBeGreaterThan((wide(at[i][1]) + wide(at[i - 1][1])) / 2)
    expect(at.some(x => x[1] === a)).toBe(true); expect(svg).not.toContain(`>${end}<`)
  }
})
it('names a group of marks as a group', () => expect(itemName('m_chataf')).toContain('יחד'))
