import * as THREE from 'three'
import type { Place } from './map'

/** A round floating letter above a place: bright even while the place is grey, so she can see where to go. */
export async function makeSign(place: Place): Promise<THREE.Sprite> {
  await document.fonts.load('700 200px Rubik', place.id)
  const c = document.createElement('canvas'); c.width = c.height = 384
  const x = c.getContext('2d')!; x.scale(0.75, 0.75)
  const disc = (r: number, fill: string | CanvasGradient) => { x.beginPath(); x.arc(256, 250, r, 0, 7); x.fillStyle = fill; x.fill() }
  x.shadowColor = '#2b214055'; x.shadowBlur = 18; x.shadowOffsetY = 8; disc(226, '#fffdf7'); x.shadowColor = 'transparent'
  const g = x.createRadialGradient(190, 160, 20, 256, 250, 205); g.addColorStop(0, '#ffffff'); g.addColorStop(0.16, place.tint); g.addColorStop(1, place.tint)
  disc(200, place.tint); x.globalAlpha = 0.35; disc(200, g); x.globalAlpha = 1
  x.fillStyle = '#fff'; x.font = '700 290px Rubik'; x.textAlign = 'center'
  const m = x.measureText(place.id === 'י' ? 'ב' : place.id) // י hangs from the top line, as in writing
  x.fillText(place.id, 256, 250 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false, fog: false, opacity: 0 }))
  s.position.set(...place.sign); s.scale.setScalar(1.75); s.userData.place = place
  return s
}
