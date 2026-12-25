import type { Paint } from '../../content/paints'

/** צבע לפי גוון, רוויה ובהירות, בלי ספרייה. הכול בין 0 ל־1, והגוון במעלות */
export function toHsl(r: number, g: number, b: number): [number, number, number] {
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)]
  const [l, d] = [(max + min) / 2, max - min]
  if (!d) return [0, 0, l]
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h * 60, d / (1 - Math.abs(2 * l - 1)), l]
}

export function toRgb(h: number, s: number, l: number): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return [f(0), f(8), f(4)]
}

const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

/** מחליף בפיקסלים את הצבע העיקרי של הכלי. העיטורים, הזכוכית והגלגלים נשארים */
export function repaint(pixels: Uint8ClampedArray, { hue, light = 1 }: Paint) {
  const weight = new Array<number>(36).fill(0)
  const each = (visit: (i: number, hsl: [number, number, number]) => void) => {
    for (let i = 0; i < pixels.length; i += 4)
      if (pixels[i + 3]! > 20) visit(i, toHsl(pixels[i]! / 255, pixels[i + 1]! / 255, pixels[i + 2]! / 255))
  }
  each((_, [h, s, l]) => {
    if (s > 0.2 && l > 0.06 && l < 0.94) weight[Math.floor(h / 10) % 36]! += s
  })
  const main = weight.indexOf(Math.max(...weight)) * 10 + 5
  each((i, [h, s, l]) => {
    if (s < 0.12 || apart(h, main) > 20) return
    const rgb = toRgb(hue, s, Math.min(0.95, l * light))
    for (let k = 0; k < 3; k++) pixels[i + k] = rgb[k]! * 255
  })
}

export function painted(image: HTMLImageElement, paint: Paint) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const c = canvas.getContext('2d')!
  c.drawImage(image, 0, 0)
  const data = c.getImageData(0, 0, canvas.width, canvas.height)
  repaint(data.data, paint)
  c.putImageData(data, 0, 0)
  return canvas
}
