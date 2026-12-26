const part = (v: number) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
/** How clearly white can be read on this colour: 1 not at all, 21 perfectly. Large letters need 3. */
export const onWhite = (hex: string): number => { const [r, g, b] = rgb(hex).map(part); return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) }
/** How far apart two colours are in brightness, 1 to 21. Small text needs 4.5. */
export const contrast = (a: string, b: string): number => { const [x, y] = [onWhite(a), onWhite(b)]; return Math.max(x, y) / Math.min(x, y) }
const DARK = '#2b2140'
/** Dark or white, whichever is easier to read on this colour. */
export const inkOn = (hex: string): string => contrast(DARK, hex) > onWhite(hex) ? DARK : '#ffffff'
const known = new Map<string, string>()
/** The same colour, only as much darker as white letters on it, or it on white paper, need to be read easily. */
export function deep(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex
  let out = known.get(hex); if (out) return out
  let c = rgb(hex); out = hex
  while (onWhite(out) < 3.1) { c = c.map(v => v * 0.97); out = '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('') }
  known.set(hex, out); return out
}
