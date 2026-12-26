/** Story people who share a body with one of the five models but wear their own colours. */
export const CAST: Record<string, { from: string; wear: Record<string, string>; /** a beard of this colour */ beard?: string }> = {
  nachman: { from: 'chanan', wear: { blue: '#4fb05f', navy: '#7a5a3a', purple: '#ff8a1f', hairbrown: '#33241f' } },
  karin: { from: 'chana', wear: { red: '#19b5a5', yellow: '#ff7fb0', turq: '#ffc93c' } },
  racheli: { from: 'ahuva', wear: { red: '#7c4dff', turq: '#ff7fb0', navy: '#7c4dff', orange: '#ffc93c' } },
  malki: { from: 'neighbour', wear: { purple: '#e8407f', blue: '#ffa63d', navy: '#8a3b6b' } },
  tamar: { from: 'hadassa', wear: { orange: '#3fa35a', pink: '#ffc93c', hairblond: '#6b3f26' } },
  yaakov: { from: 'chanan', wear: { blue: '#a5703f', navy: '#3f5c3a', purple: '#3fa35a' } },
  dan: { from: 'chanan', wear: { blue: '#ffc93c', navy: '#31629a', purple: '#3f7df5', hairbrown: '#b5562b' } },
  gad: { from: 'chanan', wear: { blue: '#e8604f', navy: '#5a4a7a', purple: '#2b4a9a', hairbrown: '#33241f' } },
  vered: { from: 'chana', wear: { red: '#e8407f', yellow: '#8fd06a', turq: '#ffd9e6' } },
  aba: { from: 'chanan', wear: { blue: '#f4efe6', navy: '#2b2f55', purple: '#2b2f55', hairbrown: '#33241f' }, beard: '#33241f' },
  saba: { from: 'chanan', wear: { blue: '#8fa9d6', navy: '#4b4a63', purple: '#4b4a63', hairbrown: '#e6e2ea' }, beard: '#efecf2' },
  savta: { from: 'neighbour', wear: { purple: '#5b8bd6', blue: '#b79ae0', navy: '#5d5487', yellow: '#ffffff' } },
}

/** The kippah lies a little too flat on the round hair, which comes through its middle. Here it is arched as much as the head needs. Works on the loaded model, once. */
export function archKippah(model: { traverse(f: (o: object) => void): void }) {
  model.traverse(o => {
    const m = o as { material?: { name: string }; geometry?: { getAttribute(n: string): { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number; setY(i: number, v: number): void; needsUpdate: boolean } } }
    if (m.material?.name !== 'purple' || !m.geometry) return
    const p = m.geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 2.05) p.setY(i, p.getY(i) + 0.055 * Math.sqrt(Math.max(0, 1 - Math.hypot(p.getX(i), p.getZ(i) + 0.17) / 0.29)))
    p.needsUpdate = true
  })
}
