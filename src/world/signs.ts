import * as THREE from 'three'
import type { Place } from './map'

/** How much nearer to the eye than it really is a sign counts, in metres: its own roof or wall then never cuts it. More from above, where every sign lies over its place. */
export const nearer = { value: 1.7 }
const paper = (map: THREE.Texture) => {
  const m = new THREE.SpriteMaterial({ map, toneMapped: false, fog: false, opacity: 0 })
  m.onBeforeCompile = s => { s.uniforms.uAhead = nearer; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uAhead;').replace('gl_Position = projectionMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition; { vec4 q = projectionMatrix * vec4(mvPosition.xy, min(mvPosition.z + uAhead, -.3), 1.); gl_Position.z = q.z / q.w * gl_Position.w; }') }
  m.customProgramCacheKey = () => 'sign'; return m
}
/** A round floating letter above a place: bright even while the place is grey, so she can see where to go. */
export async function makeSign(place: Place): Promise<THREE.Sprite> {
  if (place.picture) return makeBoard(place)
  const face = place.face ?? place.id
  await document.fonts.load('700 200px Rubik', face)
  const c = document.createElement('canvas'); c.width = c.height = 384
  const x = c.getContext('2d')!; x.scale(0.75, 0.75)
  const disc = (r: number, fill: string | CanvasGradient) => { x.beginPath(); x.arc(256, 250, r, 0, 7); x.fillStyle = fill; x.fill() }
  x.shadowColor = '#2b214055'; x.shadowBlur = 18; x.shadowOffsetY = 8; disc(226, '#fffdf7'); x.shadowColor = 'transparent'
  const g = x.createRadialGradient(190, 160, 20, 256, 250, 205); g.addColorStop(0, '#ffffff'); g.addColorStop(0.16, place.tint); g.addColorStop(1, place.tint)
  disc(200, place.tint); x.globalAlpha = 0.35; disc(200, g); x.globalAlpha = 1
  x.fillStyle = '#fff'; x.font = '700 290px Rubik'; x.textAlign = 'center'; x.direction = place.face ? 'ltr' : x.direction
  if (place.face) x.font = `700 ${Math.floor(Math.min(230, 290 * 330 / x.measureText(face).width))}px Rubik`
  const m = x.measureText(face === 'י' ? 'ב' : face) // י hangs from the top line, as in writing
  x.fillText(face, 256, 250 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const s = new THREE.Sprite(paper(map))
  s.position.set(...place.sign); s.scale.setScalar(1.75); s.userData.place = place
  return s
}

/** How wide and high a board is, in metres. A round sign has no size of its own. */
const BOARD = { w: 3.5, h: 2.45 }
/** The sign of a stall: a picture of what is done there, and under it the same in words. */
async function makeBoard(place: Place): Promise<THREE.Sprite> {
  const W = 700, H = 490, pic = new Image(); pic.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(place.picture!)}`
  await Promise.all([document.fonts.load('700 100px Rubik', place.title), pic.decode().catch(() => { /* the words remain */ })])
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!
  const plate = (e: number, r: number, fill: string) => { x.beginPath(); x.roundRect(e, e, W - 2 * e, H - 2 * e - 8, r); x.fillStyle = fill; x.fill() }
  x.shadowColor = '#2b214066'; x.shadowBlur = 14; x.shadowOffsetY = 6; plate(12, 58, place.tint); x.shadowColor = 'transparent'
  x.beginPath(); x.roundRect(26, 26, W - 52, 306, [44, 44, 12, 12]); x.fillStyle = '#fffdf7'; x.fill()
  if (pic.naturalWidth) x.drawImage(pic, 40, 44, 620, 620 * 104 / 240)
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.direction = 'rtl'; x.font = '700 100px Rubik'
  x.font = `700 ${Math.floor(Math.min(84, 100 * 620 / x.measureText(place.title!).width))}px Rubik`; x.textBaseline = 'middle'; x.fillText(place.title!, W / 2, 405)
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const s = new THREE.Sprite(paper(map))
  s.position.set(...place.sign); s.scale.set(BOARD.w, BOARD.h, 1); s.userData.place = place; s.userData.board = true
  return s
}
/** Size of a sign now. `high`: 1 when she looks from above, where signs grow; boards only as far as their neighbours allow. */
export function sizeSign(s: THREE.Sprite, near: boolean, high: number, pulse: number) {
  if (s.userData.board) { const k = (near ? 1.08 : 1) * Math.min(1.85, 1 + high * 0.9) * (1 + (pulse - 1) * 0.5); s.scale.set(BOARD.w * k, BOARD.h * k, 1) } else s.scale.setScalar((near ? 2.2 : 1.75) * (1 + high * 0.9) * pulse)
}

const v = new THREE.Vector3()
/** A sign that would lie under the buttons at the side of the screen moves just out of their way. `box`: left, top, right and bottom of the buttons, in points. */
export function dodge(s: THREE.Sprite, camera: THREE.PerspectiveCamera, box: [number, number, number, number] | null, k: number, w = innerWidth, h = innerHeight) {
  let to = 0, down = 0; v.copy(s.position).applyMatrix4(camera.matrixWorldInverse)
  if (box && v.z < -0.5) {
    const scale = h / 2 / Math.tan(camera.fov * Math.PI / 360) / -v.z, x = w / 2 + v.x * scale, y = h / 2 - v.y * scale, rx = s.scale.x * scale / 2, ry = s.scale.y * scale / 2, [left, top, right, bottom] = box
    if (x > left && x - rx < right + 6 && y + ry > top && y - ry < bottom) { const a = right + 6 - (x - rx), b = bottom + 6 - (y - ry); if (a <= b) to = a / scale / s.scale.x; else down = b / scale / s.scale.y }
  }
  s.center.x += (0.5 - Math.min(1.2, to) - s.center.x) * k; s.center.y += (0.5 + Math.min(1.2, down) - s.center.y) * k
}

/** "You are here", for the view from above: a pin whose tip rests on her head. */
export function makePin(): THREE.Sprite {
  const c = document.createElement('canvas'); c.width = 128; c.height = 168
  const x = c.getContext('2d')!; x.translate(64, 62)
  x.beginPath(); x.moveTo(0, 100); x.bezierCurveTo(-14, 62, -56, 40, -56, 0); x.arc(0, 0, 56, Math.PI, 0); x.bezierCurveTo(56, 40, 14, 62, 0, 100)
  x.fillStyle = '#7c4dff'; x.fill(); x.lineWidth = 9; x.strokeStyle = '#fffdf7'; x.stroke()
  x.fillStyle = '#fffdf7'; x.beginPath(); x.moveTo(0, 28); x.bezierCurveTo(-46, -4, -20, -36, 0, -14); x.bezierCurveTo(20, -36, 46, -4, 0, 28); x.fill()
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false, fog: false, depthTest: false, transparent: true }))
  s.center.set(0.5, 0.03); s.renderOrder = 5; s.visible = false; return s
}
