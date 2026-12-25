/** Small drawn scenes that sit above the answers in a game. */
const make = (cls: string, html: string) => { const d = document.createElement('div'); d.className = `scene ${cls}`; d.innerHTML = html; d.setAttribute('aria-hidden', 'true'); return d }

const envelope = (c: string, dark: string, mark: string) => `<svg viewBox="0 0 120 84"><rect x="3" y="14" width="114" height="67" rx="9" fill="${c}"/><path class="flap" d="M5 20Q60 ${-8} 115 20L66 53q-6 4-12 0z" fill="${dark}"/><path d="M6 78L48 47M114 78L72 47" stroke="${dark}" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="44" r="15" fill="#fffdf7"/>${mark}</svg>`
const HEART = '<path d="M60 53c-15-9-9-19 0-13 9-6 15 4 0 13z" fill="#e8407f"/>', PENCIL = '<path d="M53 51l1.5-5L64 36.5l4 4L58.5 50z" fill="#ff8a1f"/>'
/** "אימון" and "שולטת": a word she read moves across once it was right on two separate days. */
export function envelopesPicture() {
  const element = make('envelopes', `<div class="env">${envelope('#ffd9a0', '#ffc06b', PENCIL)}<b>אִמּוּן</b><i>0</i></div><div class="env">${envelope('#d9c9ff', '#b79bff', HEART)}<b>שׁוֹלֶטֶת</b><i>0</i></div>`)
  const [train, master] = [...element.children] as HTMLElement[]
  return {
    element,
    count(a: number, b: number) { train.querySelector('i')!.textContent = String(a); master.querySelector('i')!.textContent = String(b) },
    /** the card flies into its envelope */
    post(tile: HTMLElement, mastered: boolean) {
      const to = (mastered ? master : train), a = tile.getBoundingClientRect(), b = to.getBoundingClientRect()
      const ghost = tile.cloneNode(true) as HTMLElement; ghost.className = 'tile flying'; ghost.setAttribute('aria-hidden', 'true'); ghost.tabIndex = -1
      Object.assign(ghost.style, { position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: '0', pointerEvents: 'none', zIndex: '6' })
      document.querySelector('#ui')!.append(ghost)
      const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height * 0.35 - a.top - a.height / 2
      ghost.animate([{ transform: 'none' }, { transform: `translate(${dx * 0.5}px,${dy - 40}px) scale(.8)`, offset: 0.6 }, { transform: `translate(${dx}px,${dy}px) scale(.12)`, opacity: 0.4 }], { duration: 750, easing: 'ease-in-out' }).onfinish = () => { ghost.remove(); to.classList.remove('got'); void to.offsetWidth; to.classList.add('got') }
      setTimeout(() => ghost.remove(), 1200)
    },
  }
}

const TURTLE = '<g class="gabi"><ellipse cx="0" cy="-3" rx="4" ry="5" fill="#a9d77b" transform="translate(-9 1)"/><ellipse cx="0" cy="-3" rx="4" ry="5" fill="#a9d77b" transform="translate(9 1)"/><circle cx="-19" cy="-15" r="7.5" fill="#a9d77b"/><circle cx="-21.5" cy="-16.5" r="1.5" fill="#2b2140"/><path d="M-16-9q4 4 7 2l-2 7z" fill="#7c4dff"/><path d="M-15-5a15 14 0 0 1 30 0z" fill="#4f9a63"/><path d="M-16-5h32" stroke="#f0ce82" stroke-width="3.5" stroke-linecap="round"/><path d="M-5-14l5-3 5 3v5h-10z" fill="#7cc07a"/></g>'
/** Gabi crosses from right to left. Every answer lays one more plank. */
export function bridgePicture(steps: number) {
  const x = (n: number) => 262 - n * (204 / steps), w = 204 / steps
  const planks = Array.from({ length: steps }, (_, i) => `<rect class="plank" x="${x(i + 1) + 1.5}" y="60" width="${w - 3}" height="9" rx="3" fill="#b9773f"/>`).join('')
  const element = make('bridge', `<svg viewBox="0 0 320 112"><path d="M0 92q20-7 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V112H0z" fill="#7fd0ee"/><path d="M0 62h52q8 0 8 9v41H0zM320 62h-52q-8 0-8 9v41h60z" fill="#7cc46a"/><path d="M58 34Q160 62 262 34" fill="none" stroke="#8a5230" stroke-width="3"/>${[58, 262].map(p => `<rect x="${p - 4}" y="26" width="8" height="44" rx="3" fill="#8a5230"/>`).join('')}${planks}<path d="M22 60v-24M22 36l18 7-18 7" fill="#e8407f" stroke="#e8407f" stroke-width="3" stroke-linejoin="round"/><g class="walker">${TURTLE}</g></svg>`)
  const walker = element.querySelector<SVGGElement>('.walker')!, all = [...element.querySelectorAll('.plank')]
  const to = (n: number) => { walker.style.transform = `translate(${n === 0 ? 288 : n === steps ? 36 : x(n) + w / 2}px,61px)` }
  to(0)
  return { element, step(n: number) { all[n - 1]?.classList.add('on'); to(n) } }
}

/** Placed from the right, lit from the left, with the helper candle burning in the middle. */
export function candlesPicture() {
  const colours = ['#3f7df5', '#ff8a1f', '#e8407f', '#19b5a5', '#7c4dff', '#ffc93c', '#e8403f', '#3fa35a'], at = (i: number) => 24 + i * 30 + (i > 3 ? 32 : 0)
  const candle = (x: number, y: number, c: string, cls: string) => `<rect x="${x - 4.5}" y="${y}" width="9" height="${96 - y - (cls ? 0 : 14)}" rx="2.5" fill="${c}"/><path class="flame ${cls}" d="M${x} ${y - 22}q9 12 0 20q-9-8 0-20z" fill="#ffb52e"/>`
  const element = make('candles', `<svg viewBox="0 0 290 128">${colours.map((c, i) => candle(at(i), 60, c, 'wait')).join('')}${candle(145, 40, '#fff3d6', '')}<path d="M10 97h270M145 82v36" stroke="#d9a520" stroke-width="8" stroke-linecap="round"/><path d="M104 122h82" stroke="#d9a520" stroke-width="9" stroke-linecap="round"/></svg>`)
  const flames = [...element.querySelectorAll('.flame.wait')]
  return { element, light(n: number) { flames[n - 1]?.classList.remove('wait') } }
}
