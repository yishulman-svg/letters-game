import type * as THREE from 'three'

export interface Person { object: THREE.Object3D; act(name: string): void }
export interface Stage {
  /** people and objects are placed relative to her; `from` lets a person walk in from that side */
  person(name: string, x: number, z: number, from?: number): Promise<Person>
  thing(name: string, size: number, x: number, y: number, z: number): THREE.Object3D
  every(f: (dt: number, t: number) => void): void
  move(ms: number, f: (k: number) => void): Promise<void>
}
/** What turns into the letter when the sound is heard, and what else happens then. */
export interface Turn { into: THREE.Object3D; also?: () => void }

const wave = (o: THREE.Object3D, s: Stage, turn = 0.1, speed = 2) => s.every((_, t) => { o.rotation.z = Math.sin(t * speed) * turn })

/** One small scene for every letter after the first five. */
export const SCENES: Record<string, (s: Stage) => Promise<Turn>> = {
  async נ(s) {
    const c = s.thing('mechonit', 0.85, -1.75, 0.75, 0.4), a = await s.person('nachman', 1.7, 0.3, 2)
    s.every((_, t) => { if (c.visible && c.position.y < 0.8) c.rotation.z = Math.max(0, Math.sin(t * 5)) * 0.06 })
    return { into: c, also: () => a.act('cheer') }
  },
  async ק(s) {
    const a = await s.person('karin', 1.7, 0.2, 2), k = s.thing('kartiv', 0.55, -1.4, 1.35, 0.6); wave(k, s)
    return { into: k, also: () => a.act('cheer') }
  },
  async ש(s) {
    const c = s.thing('shaon', 0.7, 1.55, 1, 0.5); s.thing('kadur', 0.42, -1.7, 0.4, 0.8)
    s.every((_, t) => { c.rotation.z = Math.sin(t * 22) * 0.05 * Math.max(0, Math.sin(t * 1.6)) })
    return { into: c }
  },
  async ר(s) {
    const a = await s.person('racheli', 1.75, 0.2), t = s.thing('rakevet', 0.9, -5, 0.7, 0.7)
    void s.move(3600, k => { t.position.x += (-1.75 - t.position.x) * Math.min(1, k * k * 0.3) })
    return { into: t, also: () => a.act('cheer') }
  },
  async מ(s) {
    const a = await s.person('malki', 1.75, 0.2, 2), b = await s.person('chana', -2.5, -0.3), p = s.thing('sir', 0.62, -1.25, 0.6, 0.8)
    return { into: p, also: () => { a.act('cheer'); b.act('cheer') } }
  },
  async ת(s) {
    const a = await s.person('tamar', 1.75, 0.2, 2), t = s.thing('tanin', 0.95, -1.75, 0.75, 0.5); wave(t, s, 0.05, 3)
    return { into: t, also: () => a.act('cheer') }
  },
  async י(s) {
    const a = await s.person('yaakov', 1.75, 0.2, 2), m = s.thing('yareach', 0.65, -0.2, 3.4, -0.4), o = s.thing('yanshuf', 0.6, -1.55, 0.65, 0.6)
    s.every((_, t) => { o.rotation.y = Math.sin(t * 1.3) * 0.5 }); wave(m, s, 0.08, 1.5)
    return { into: m, also: () => a.act('cheer') }
  },
  async כ(s) {
    const k = s.thing('kad', 0.72, 1.6, 0.72, 0.4), p = s.thing('karit', 0.62, -1.6, 0.35, 0.6), d = s.thing('dot', 0.22, -1.6, 1, 0.7); p.rotation.x = -1.1
    s.every((_, t) => { d.position.y = 0.72 + Math.abs(Math.sin(t * 3)) * 0.75 }); return { into: k }
  },
  async ד(s) {
    const a = await s.person('dan', 1.75, 0.1), d = s.thing('dag', 0.6, -1.5, 0.8, 0.6); a.act('sit')
    s.every((_, t) => { if (d.position.y < 2.4) { const j = Math.abs(Math.sin(t * 1.9)); d.position.y = 0.55 + j * 1.1; d.rotation.z = Math.cos(t * 1.9) * Math.sign(Math.sin(t * 1.9)) * 0.5 } })
    return { into: d, also: () => a.act('cheer') }
  },
  async ג(s) {
    const a = await s.person('gad', 1.75, 0.2, 2), g = s.thing('gamal', 0.95, -4, 0.93, 0.3), from = g.position.x
    void s.move(2800, k => { g.position.x = from + 2.2 * k; g.rotation.z = Math.sin(k * 25) * 0.04 }); return { into: g, also: () => a.act('cheer') }
  },
  async ע(s) {
    const b = s.thing('buba', 0.85, 1.55, 0.85, 0.5), c = s.thing('anan', 0.75, -3.5, 2.9, -0.2), from = c.position.x
    s.every((_, t) => { b.rotation.y = Math.sin(t * 1.2) * 0.3 }); void s.move(4500, k => { c.position.x = from + 2.2 * k }); return { into: c }
  },
  async פ(s) {
    const p = s.thing('parpar', 0.6, 1.5, 1.7, 0.6)
    s.every((_, t) => { if (p.position.y < 2.6) { p.scale.x = p.scale.y * (0.65 + 0.35 * Math.sin(t * 9)); p.position.x += Math.cos(t * 1.7) * 0.012; p.position.y = 1.7 + Math.sin(t * 2.4) * 0.35 } })
    return { into: p }
  },
  async ו(s) {
    const a = await s.person('vered', 1.75, 0.2, 2), r = s.thing('vered', 0.2, -1.45, 0.9, 0.6)
    void s.move(4500, k => { if (k < 1) r.scale.setScalar(0.2 + 0.65 * k) }); return { into: r, also: () => a.act('cheer') }
  },
  async צ(s) {
    const p = s.thing('tzalachat', 0.75, 1.5, 0.95, 0.5), z = s.thing('tzav', 0.9, -1.6, 0.68, 0.5); s.every((_, t) => { z.position.y = 0.68 + Math.abs(Math.sin(t * 4)) * 0.1; if (p.position.y < 1) p.rotation.x = Math.sin(t * 8) * 0.05 })
    return { into: p }
  },
  async ז(s) {
    const l = s.thing('ale', 1.05, -1.6, 0.35, 0.5), z = s.thing('zachal', 0.7, -2.6, 0.85, 0.6); l.rotation.x = -1.3
    s.every((_, t) => { if (z.position.y < 1) z.scale.x = z.scale.y * (1 + 0.1 * Math.sin(t * 4)) }); void s.move(6000, k => { if (z.position.y < 1) z.position.x += (-1.4 - z.position.x) * 0.004 * (1 + k) }); return { into: z }
  },
  async ט(s) { const p = s.thing('tavas', 1, 1.7, 0.95, 0.3); s.every((_, t) => { p.rotation.y = Math.sin(t * 1.4) * 0.35 }); return { into: p } },
  async ס(s) {
    const a = await s.person('savta', 1.75, 0.2, 2), b = s.thing('sabon', 0.62, -1.4, 0.55, 0.7); s.thing('sal', 0.6, -2.7, 0.45, 0.3)
    for (let i = 0; i < 7; i++) { const u = s.thing('bua', 0.1 + (i % 3) * 0.06, -1.9 + i * 0.22, 1, 0.6); s.every((_, t) => { const k = (t * 0.32 + i * 0.31) % 1; u.position.y = 0.8 + k * 2.2; u.visible = k < 0.94 }) }
    return { into: b, also: () => a.act('cheer') }
  },
  async ץ(s) {
    const z = s.thing('tzav', 0.8, -4.5, 0.6, 0.8), f = s.thing('degel', 0.8, 1.7, 0.85, 0.2)
    void s.move(5200, k => { z.position.x = -4.5 + 5.6 * k; z.position.y = 0.6 + Math.abs(Math.sin(k * 30)) * 0.12 }); return { into: f }
  },
}
/** What appears when a word has been read. */
export const WORD_PEOPLE: Record<string, string> = { ach: 'chanan', ba: 'chanan', baa: 'chana', chana: 'chana', ratz: 'chanan', kafatz: 'chanan', tamar: 'tamar', yeled: 'chanan' }
export const WORD_THINGS: Record<string, string> = {
  aba: 'heart', saba: 'heart', lach: 'drop', tal: 'drop', chala: 'chala', shabat: 'chala', banana: 'banana', nachal: 'yam', nahar: 'yam', yam: 'yam', nachash: 'nachash', har: 'har', barak: 'barak', kar: 'kartiv', cham: 'shemesh',
  bakar: 'para', para: 'para', marak: 'sir', chaya: 'lavi', malka: 'keter', kad: 'kad', yad: 'yad', dvash: 'dvash', dag: 'dag', gan: 'vered', anan: 'anan', kaf: 'kaf', daf: 'daf', vav: 'vav', tzav: 'tzav', matza: 'matza',
  zahav: 'zahav', sal: 'sal', kana: 'sal', chalav: 'chalav', arnav: 'arnav', zaz: 'zachal', rach: 'karit', katan: 'achbar', lavan: 'anan', kal: 'balon',
  mits: 'mits', sir: 'sir', pil: 'pil', shir: 'shir', ir: 'bayit', tik: 'tik', ets: 'ets', chets: 'chets', lev: 'heart', ner: 'ner', shen: 'shen', zer: 'zer', shemesh: 'shemesh', keter: 'keter', degel: 'degel', lechem: 'lechem', geshem: 'geshem', kelev: 'kelev',
  kos: 'kos', or: 'or', chol: 'chol', chof: 'yam', tof: 'tof', dov: 'dov', sus: 'sus', tut: 'tut', chut: 'chut', shuk: 'sal', lul: 'lul', gur: 'kelev', buba: 'buba', suka: 'suka', sulam: 'sulam', dubi: 'dov', chupa: 'chupa',
  parpar: 'parpar', achbar: 'achbar', glida: 'glida', tmuna: 'tmuna', chamor: 'chamor', chalom: 'yareach', egoz: 'egoz', oniya: 'oniya', agala: 'agala', hadas: 'hadas', anavim: 'anavim', emet: 'emet', oranim: 'oranim',
}
