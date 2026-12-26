import type { Stall } from './content'

/** What is done in each stall, as a picture: on the sign above it and in the list. Real amounts, so that they can be counted. */
const circle = (x: number, y: number, r: number, c: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${more}/>`
const shine = (x: number, y: number, r: number) => circle(x - r * 0.32, y - r * 0.34, r * 0.24, '#fff', ' opacity=".55"')
type Draw = (x: number, y: number, r: number) => string
const apple: Draw = (x, y, r) => circle(x - r * 0.28, y, r * 0.76, '#e8403f') + circle(x + r * 0.28, y, r * 0.76, '#e8403f') + `<path d="M${x} ${y - r * 0.55}v${-r * 0.5}" stroke="#8a5230" stroke-width="${r * 0.18}" stroke-linecap="round"/><path d="M${x} ${y - r * 0.7}q${r * 0.7} ${-r * 0.55} ${r * 0.85} 0q${-r * 0.5} ${r * 0.4} ${-r * 0.85} 0z" fill="#3fa35a"/>` + shine(x - r * 0.1, y, r)
const orange: Draw = (x, y, r) => circle(x, y, r, '#ff8a1f') + `<path d="M${x} ${y - r * 0.8}q${r * 0.6} ${-r * 0.5} ${r * 0.8} 0q${-r * 0.4} ${r * 0.35} ${-r * 0.8} 0z" fill="#3fa35a"/>` + shine(x, y, r)
const lemon: Draw = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.12}" ry="${r * 0.82}" fill="#ffc93c"/>` + circle(x + r * 1.08, y, r * 0.2, '#ffc93c') + shine(x, y, r)
const bun: Draw = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.08}" ry="${r * 0.82}" fill="#c9812f"/><path d="M${x - r * 0.5} ${y - r * 0.3}l${r * 0.3} ${r * 0.5}M${x} ${y - r * 0.42}l${r * 0.3} ${r * 0.5}" stroke="#f3d29b" stroke-width="${r * 0.18}" stroke-linecap="round"/>`
const dove: Draw = (x, y, r) => `<g><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.62}" fill="#8fb0e8"/>${circle(x + r * 0.8, y - r * 0.55, r * 0.42, '#8fb0e8')}<path d="M${x + r * 1.18} ${y - r * 0.62}l${r * 0.36} ${r * 0.14}l${-r * 0.38} ${r * 0.18}z" fill="#ff8a1f"/><path d="M${x - r * 0.8} ${y - r * 0.12}l${-r * 0.8} ${-r * 0.34}l${r * 0.24} ${r * 0.72}z" fill="#8fb0e8"/><path d="M${x - r * 0.5} ${y - r * 0.2}q${r * 0.5} ${r * 0.8} ${r * 0.95} 0z" fill="#5f86cc"/>${circle(x + r * 0.9, y - r * 0.62, r * 0.09, '#2b2140')}</g>`
const flying: Draw = (x, y, r) => `<g transform="rotate(-24 ${x} ${y})">${dove(x, y, r)}<path d="M${x - r * 0.45} ${y - r * 0.2}q${-r * 0.3} ${-r * 1.3} ${r * 0.2} ${-r * 1.5}q${r * 0.7} ${r * 0.6} ${r * 0.5} ${r * 1.4}z" fill="#5f86cc"/></g>`
const flower = (c: string): Draw => (x, y, r) => [0, 1, 2, 3, 4].map(i => circle(+(x + Math.sin(i * 1.2566) * r * 0.62).toFixed(1), +(y - Math.cos(i * 1.2566) * r * 0.62).toFixed(1), r * 0.46, c)).join('') + circle(x, y, r * 0.36, '#ffc93c')
const pop = (c: string): Draw => (x, y, r) => `<rect x="${x - r * 0.14}" y="${y + r * 0.5}" width="${r * 0.28}" height="${r * 0.75}" rx="${r * 0.12}" fill="#cf9a5e"/><path d="M${x - r * 0.55} ${y + r * 0.6}v${-r * 1.1}a${r * 0.55} ${r * 0.55} 0 0 1 ${r * 1.1} 0v${r * 1.1}z" fill="${c}"/>`
/** A crate with ten in it: `w` wide. */
const crate = (x: number, y: number, w: number, c: string) => { let s = `<rect x="${x}" y="${y}" width="${w}" height="${w * 0.52}" rx="${w * 0.07}" fill="#b57b4a"/><rect x="${x + w * 0.05}" y="${y + w * 0.05}" width="${w * 0.9}" height="${w * 0.42}" rx="${w * 0.05}" fill="#f3dcb8"/>`; for (let i = 0; i < 10; i++) s += circle(+(x + w * (0.16 + (i % 5) * 0.17)).toFixed(1), +(y + w * (0.16 + Math.floor(i / 5) * 0.2)).toFixed(1), +(w * 0.078).toFixed(1), c); return s }
const row = (n: number, d: Draw, x: number, y: number, r: number, gap: number) => Array.from({ length: n }, (_, i) => d(x + i * gap, y, r)).join('')
const box = (x: number, y: number, w: number, h: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#fff" stroke="${c}" stroke-width="4"/>`
const plus = (x: number, y: number, s = 11) => `<path d="M${x - s} ${y}h${s * 2}M${x} ${y - s}v${s * 2}" stroke="#2b2140" stroke-width="7" stroke-linecap="round"/>`
const cross = (x: number, y: number, s: number) => `<path d="M${x - s} ${y + s}L${x + s} ${y - s}" stroke="#2b2140" stroke-width="4" stroke-linecap="round"/>`
const digit = (n: number, x: number, y: number, size: number) => `<text x="${x}" y="${y}" font-family="Rubik, Arial, sans-serif" font-weight="700" font-size="${size}" text-anchor="middle" fill="#4a3690">${n}</text>`
const RED = '#e8403f', BLUE = '#3f7df5', WOOD = '#d9a05c'

const DRAW: Record<string, () => string> = {
  // one apple for each number
  apples: () => [1, 2, 3, 4, 5].map(n => apple(n * 40, 44, 17) + digit(n, n * 40, 96, 32)).join(''),
  // a tray with ten places, eight of them full
  bakery: () => box(20, 8, 200, 88, WOOD) + Array.from({ length: 10 }, (_, i) => { const x = 44 + (i % 5) * 38, y = 31 + Math.floor(i / 5) * 42; return i < 8 ? bun(x, y, 15) : circle(x, y, 13, 'none', ' stroke="#d8c3a0" stroke-width="3" stroke-dasharray="5 5"') }).join(''),
  // two and three
  baskets: () => box(6, 16, 88, 72, RED) + row(2, orange, 31, 53, 16, 38) + plus(114, 52) + box(134, 16, 100, 72, BLUE) + row(3, orange, 154, 53, 14, 30),
  // five, and two fly away
  doves: () => `<path d="M10 88H140" stroke="#8a5230" stroke-width="7" stroke-linecap="round"/>` + row(3, dove, 34, 72, 16, 42) + flying(166, 50, 16) + flying(208, 24, 16) + `<path d="M150 74q22 2 38 -12" fill="none" stroke="#b9b3c4" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 9"/>`,
  // the side with more goes down
  scales: () => `<path d="M120 14V92M92 96H148" stroke="#d9a520" stroke-width="8" stroke-linecap="round"/><path d="M48 32L192 8" stroke="#d9a520" stroke-width="7" stroke-linecap="round"/><path d="M48 32L20 74M48 32L76 74M192 8L166 44M192 8L218 44" stroke="#d9a520" stroke-width="3"/>` + row(3, lemon, 28, 66, 9.500, 20) + row(2, lemon, 38, 50, 9.500, 20) + lemon(182, 36, 9.500) + lemon(203, 36, 9.500) + `<path d="M10 74h76q-6 18 -38 18t-38 -18zM156 44h72q-6 18 -36 18t-36 -18z" fill="#f4c23a"/>`,
  // a full ten and four more
  crates: () => crate(8, 18, 132, '#ff8a1f') + row(2, orange, 172, 34, 15, 38) + row(2, orange, 172, 72, 15, 38),
  // eight and five
  flowers: () => box(4, 10, 116, 84, RED) + row(4, flower('#ff7fb0'), 24, 34, 14, 25.500) + row(4, flower('#ff7fb0'), 24, 70, 14, 25.500) + plus(137, 52, 9) + box(154, 10, 82, 84, BLUE) + row(3, flower('#7c4dff'), 171, 34, 13, 24) + row(2, flower('#7c4dff'), 183, 70, 13, 24),
  // twelve, and four are taken
  icecream: () => Array.from({ length: 12 }, (_, i) => { const x = 25 + (i % 6) * 38, y = 24 + Math.floor(i / 6) * 48, away = i > 7, one = pop(['#ff7fb0', '#19b5a5', '#ff8a1f'][i % 3])(x, y, 18); return away ? `<g opacity=".3">${one}</g>${cross(x, y + 2, 14)}` : one }).join(''),
  // ten crates of ten
  store: () => Array.from({ length: 10 }, (_, i) => crate(5 + (i % 5) * 46.500, 26 + Math.floor(i / 5) * 32, 44, '#e8403f')).join(''),
  // crates get on and off
  train: () => `<rect x="6" y="40" width="44" height="42" rx="8" fill="#7c4dff"/><rect x="2" y="30" width="52" height="11" rx="5" fill="#ffc93c"/><rect x="16" y="48" width="20" height="15" rx="3" fill="#fff"/>` + [60, 122, 184].map((x, i) => `<rect x="${x}" y="68" width="54" height="14" rx="5" fill="#19b5a5"/>` + (i < 2 ? crate(x + 4, 43, 46, '#ff8a1f') : '')).join('') + crate(188, 6, 46, '#ff8a1f') + `<path d="M200 36v22M193 51l7 8 7-8M222 58V36M215 43l7-8 7 8" fill="none" stroke="#2b2140" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` + [16, 40, 74, 100, 136, 162, 198, 224].map(x => circle(x, 88, 9, '#5b4a86') + circle(x, 88, 3.500, '#f4c23a')).join(''),
}
export const stallPicture = (s: Pick<Stall, 'id'>) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 104" width="720" height="312" aria-hidden="true">${DRAW[s.id]()}</svg>`
