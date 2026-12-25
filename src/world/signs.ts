import * as THREE from 'three'
import type { Place } from './map'

/** A round floating letter above a place: bright even while the place is grey, so she can see where to go. */
export async function makeSign(place: Place): Promise<THREE.Sprite> {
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
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false, fog: false, opacity: 0 }))
  s.position.set(...place.sign); s.scale.setScalar(1.75); s.userData.place = place
  return s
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
