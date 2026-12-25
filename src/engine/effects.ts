import type { Tier } from '../../content/items'

/*
 * מה שזז סביב סקין ברמות הגבוהות: באמרלד עשן והברקה, בפלטינה גם אלומת אור וניצוצות, וביהלום גם כניסה משלו.
 * הכול עדין ומחוץ לנתונים: בלי חצים, קווים או מספרים, כדי שלא ייראה כחלק מהשאלה.
 */

/** מקום על הכלי כשהוא פונה ימינה: x מהקצה השמאלי ו־y מהקרקע, שניהם ביחס לרוחב שלו */
type Spot = readonly [x: number, y: number]
interface Spots {
  smoke?: Spot
  lamp?: Spot
}

/** לפי מזהה הסקין. המקומות נמדדו מהדגמים ב־art/render_skins.py */
const SPOTS: Record<string, Spots> = {
  'steam-train': { smoke: [0.81, 0.6], lamp: [0.97, 0.39] },
  'observatory-express': { smoke: [0.81, 0.6], lamp: [0.97, 0.39] },
  'treasure-sled': { lamp: [0.79, 0.19] },
  'race-car': { smoke: [0.02, 0.12], lamp: [0.92, 0.15] },
  'fire-truck': { smoke: [0.02, 0.13], lamp: [0.98, 0.2] },
  'double-decker': { smoke: [0.02, 0.11], lamp: [0.98, 0.14] },
  biplane: { smoke: [0.3, 0.2] },
  'city-bike': { lamp: [0.75, 0.47] },
  'kick-scooter': { lamp: [0.95, 0.56] },
  'vintage-motorcycle': { smoke: [0.02, 0.13], lamp: [0.86, 0.42] },
  tugboat: { smoke: [0.23, 0.63], lamp: [0.88, 0.56] },
}

/** השעון של האפקטים בשניות, וכמה זמן עבר מאז שהשאלה הופיעה. נעצרים יחד עם האנימציה */
const clock = { now: 0, since: Infinity }
export function setEffectClock(now: number, since: number) {
  clock.now = now
  clock.since = since
}

const EMERALD: Tier = 5
const PLATINUM: Tier = 6
const DIAMOND: Tier = 7
/** משך הכניסה של סקין יהלום, בשניות */
export const ENTRANCE = 1.1

export interface Dressed {
  id: string
  tier: Tier
  w: number
  h: number
}

const puffs = (c: CanvasRenderingContext2D, x: number, y: number, size: number) => {
  for (let i = 0; i < 5; i++) {
    const age = (clock.now * 0.55 + i / 5) % 1
    c.fillStyle = `rgb(150 160 170 / ${0.34 * (1 - age)})`
    c.beginPath()
    c.arc(x - age * size * 5, y - age * size * 4 + Math.sin(clock.now * 3 + i * 2) * size * 0.3, size * (0.5 + age * 1.3), 0, Math.PI * 2)
    c.fill()
  }
}

/** מאחורי הכלי: עשן ואלומה. הציר כבר בפינה השמאלית העליונה של התמונה, והכלי פונה ימינה */
export function drawBehind(c: CanvasRenderingContext2D, { id, tier, w, h }: Dressed) {
  if (tier < EMERALD) return
  const { smoke, lamp } = SPOTS[id] ?? {}
  c.save()
  if (smoke && tier < DIAMOND) puffs(c, smoke[0] * w, h - smoke[1] * w, w * 0.05)
  if (lamp && tier >= PLATINUM) {
    const [x, y] = [lamp[0] * w, h - lamp[1] * w]
    const beam = c.createLinearGradient(x, 0, x + w * 0.5, 0)
    beam.addColorStop(0, tier === DIAMOND ? 'rgb(95 242 255 / 0.4)' : 'rgb(255 236 150 / 0.5)')
    beam.addColorStop(1, 'rgb(255 236 150 / 0)')
    c.fillStyle = beam
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + w * 0.5, y - w * 0.07)
    c.lineTo(x + w * 0.5, y + w * 0.16)
    c.fill()
  }
  if (tier === DIAMOND && clock.since < ENTRANCE) {
    // פס אור שנפתח מאחורי הכלי ומתפוגג
    const p = clock.since / ENTRANCE
    c.globalAlpha = 1 - p
    const streak = c.createLinearGradient(-w * 1.6 * p, 0, w, 0)
    streak.addColorStop(0, 'rgb(95 242 255 / 0)')
    streak.addColorStop(1, 'rgb(95 242 255 / 0.75)')
    c.fillStyle = streak
    c.fillRect(-w * 1.6 * p, h * 0.3, w * (1 + 1.6 * p), h * 0.45)
    c.strokeStyle = '#ff5fd2'
    c.lineWidth = Math.max(1.5, w * 0.03)
    c.beginPath()
    c.ellipse(w / 2, h / 2, w * (0.3 + 0.55 * p), h * (0.35 + 0.75 * p), 0, 0, Math.PI * 2)
    c.stroke()
  }
  c.restore()
}

let layer: HTMLCanvasElement | null = null

/** פס הברקה שעובר על הכלי עצמו, ולא על הרקע */
function shine(c: CanvasRenderingContext2D, image: CanvasImageSource, { w, h }: Dressed) {
  const at = ((clock.now * 0.4) % 1) * 2.4 - 0.7
  if (at < -0.3 || at > 1.3) return
  layer ??= document.createElement('canvas')
  const scale = 2
  layer.width = Math.ceil(w * scale)
  layer.height = Math.ceil(h * scale)
  const l = layer.getContext('2d')!
  l.drawImage(image, 0, 0, layer.width, layer.height)
  l.globalCompositeOperation = 'source-in'
  const band = l.createLinearGradient((at - 0.22) * layer.width, 0, (at + 0.22) * layer.width, layer.height * 0.35)
  band.addColorStop(0, 'rgb(255 255 255 / 0)')
  band.addColorStop(0.5, 'rgb(255 255 255 / 0.6)')
  band.addColorStop(1, 'rgb(255 255 255 / 0)')
  l.fillStyle = band
  l.fillRect(0, 0, layer.width, layer.height)
  c.drawImage(layer, 0, 0, w, h)
}

/** לפני הכלי: הברקה וניצוצות */
export function drawFront(c: CanvasRenderingContext2D, image: CanvasImageSource, dressed: Dressed) {
  const { tier, w, h } = dressed
  if (tier < EMERALD) return
  c.save()
  shine(c, image, dressed)
  if (tier >= PLATINUM) {
    for (let i = 0; i < 5; i++) {
      const beat = clock.now * 0.8 + i * 0.37
      const glow = Math.sin((beat % 1) * Math.PI)
      const turn = Math.floor(beat) + i * 5
      // מקום אחר בכל הבהוב, תמיד בתוך הצורה של הכלי
      const x = w * (0.12 + 0.76 * ((turn * 0.618) % 1))
      const y = h * (0.35 + 0.5 * ((turn * 0.414) % 1))
      const r = Math.max(2, w * 0.045) * glow
      c.fillStyle = i % 2 ? '#ffffff' : tier === DIAMOND ? '#a9f7ff' : '#fff3b0'
      c.beginPath()
      for (let k = 0; k < 8; k++) {
        const far = k % 2 ? r * 0.28 : r
        c.lineTo(x + far * Math.cos((k * Math.PI) / 4), y + far * Math.sin((k * Math.PI) / 4))
      }
      c.fill()
    }
  }
  c.restore()
}
