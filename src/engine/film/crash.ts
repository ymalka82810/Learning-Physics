import { INK, label } from '../scene'
import { HEAVY, LIGHT } from './impact'

/*
 * התנגשות. k הוא כמה עבר מאז הפגיעה, ו־power העוצמה, שניהם בין 0 ל־1.
 * פגיעה קלה: טלטלה וכמה ניצוצות. בינונית: ירידה מהפסים, שברים ועשן. חזקה: גם אש, הבזק ורעידה.
 * אין כאן אקראיות, כדי שכל ציור של אותו רגע ייצא אותו דבר.
 */

type C = CanvasRenderingContext2D
const part = (power: number, from: number) => Math.min(1, Math.max(0, (power - from) / (1 - from)))
const ease = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3

/** מטה ומקפיץ רכבת שנפגעה. side: ‏1- לזו שבאה משמאל, ‏1 לזו שבאה מימין */
export function wreck(c: C, x: number, ground: number, side: -1 | 1, k: number, power: number) {
  const jump = Math.sin(Math.PI * Math.min(1, k * 2.2))
  const off = part(power, LIGHT)
  // בפגיעה קלה הן רק נהדפות קצת אחורה ומתנדנדות
  const shake = Math.sin(k * 40) * Math.max(0, 1 - k * 2.5)
  c.translate(x + side * (6 + 8 * power + 34 * off) * ease(k * 2), ground - (3 + 46 * off) * jump)
  c.rotate(side * (0.75 * off * ease(k * 2) + 0.2 * off * jump) + 0.05 * (1 - off) * shake)
  c.translate(-x, -ground)
}

function star(c: C, x: number, y: number, r: number, points: number, turn: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const a = turn + (Math.PI * i) / points
    const d = i % 2 ? r * 0.55 : r * (i % 4 ? 0.85 : 1)
    c.lineTo(x + d * Math.cos(a), y + d * Math.sin(a))
  }
  c.closePath()
  c.fill()
}

/** x, ground: נקודת הפגיעה. w, h: גודל המסך */
export function explosion(c: C, x: number, ground: number, w: number, h: number, k: number, power: number) {
  const y = ground - 20
  const off = part(power, LIGHT)
  const blaze = part(power, 0.4)
  c.save()
  // ניצוצות בנקודת המגע, בכל עוצמה
  c.globalAlpha = Math.max(0, 1 - k * 4)
  if (c.globalAlpha > 0.01) star(c, x, y, 10 + 22 * power + 10 * ease(k * 5), 8, k * 3, '#ffd34d')
  // כשהרכבות עפות, רעידה של כל מה שמתפוצץ
  if (k < 0.3) c.translate(Math.sin(k * 190) * 5 * blaze, Math.cos(k * 230) * 4 * blaze)
  // עשן שעולה ומתפזר
  for (let i = 0; i < Math.round(12 * off); i++) {
    const rise = ease(k - i * 0.03)
    c.globalAlpha = (0.3 + 0.35 * power) * Math.min(1, k * 5) * (1 - 0.5 * k)
    c.fillStyle = i % 2 ? '#5b6570' : '#8b939c'
    c.beginPath()
    c.arc(x + ((i % 3) - 1) * (16 + 26 * rise) + (i - 4) * 4, y - 20 - rise * (60 + i * 17) * (0.4 + 0.7 * off), 6 + 6 * off + rise * (16 + (i % 4) * 4) * (0.4 + 0.8 * off), 0, Math.PI * 2)
    c.fill()
  }
  // כדור האש: גדל מהר, ודועך
  const fire = ease(k * 4)
  c.globalAlpha = Math.max(0, 1 - Math.max(0, k - 0.3) * 2.2)
  if (blaze > 0 && c.globalAlpha > 0.01) {
    const size = 0.35 + 1.05 * blaze
    c.translate(x, y)
    c.scale(size, size)
    c.translate(-x, -y)
    star(c, x, y, 20 + 74 * fire, 11, 0.2 + k, '#c4321a')
    star(c, x, y, 14 + 52 * fire, 9, 1 - k, '#ff8c1a')
    star(c, x, y, 8 + 28 * fire, 7, 0.6 + k * 2, '#ffd34d')
    c.translate(x, y)
    c.scale(1 / size, 1 / size)
    c.translate(-x, -y)
  }
  // שברים בקשתות, שנשארים על הקרקע
  c.globalAlpha = 1
  for (let i = 0; i < Math.round(3 + 25 * off); i++) {
    const a = -Math.PI * (0.08 + (0.84 * ((i * 7) % 16)) / 15)
    const speed = (95 + ((i * 37) % 90)) * (0.3 + 0.9 * power)
    const t = Math.min(k * 2.4, 2)
    const px = x + Math.cos(a) * speed * Math.min(t, 1.2)
    const py = Math.min(ground - 3, y + Math.sin(a) * speed * t + 90 * t * t)
    const size = 4 + (i % 3) * 3
    c.save()
    c.translate(px, py)
    c.rotate(py >= ground - 3 ? i : k * (8 + i))
    c.fillStyle = [INK, '#c4321a', '#2f7fd8', '#9aa7b2'][i % 4]!
    if (i % 5 === 0) {
      c.beginPath()
      c.arc(0, 0, size * 0.8, 0, Math.PI * 2)
      c.fill()
    } else c.fillRect(-size / 2, -size / 4, size, size / 2 + 1)
    c.restore()
  }
  // הבזק של רגע הפגיעה
  if (k < 0.12 && blaze > 0) {
    c.globalAlpha = 0.9 * blaze * (1 - k / 0.12)
    c.fillStyle = '#fff'
    c.fillRect(0, 0, w, h)
  }
  c.globalAlpha = 1
  const pop = 1 + 0.6 * (1 - ease(k * 3))
  c.translate(Math.min(w - 50, Math.max(50, x)), Math.max(56, y - 130))
  c.rotate(-0.12)
  const big = (1.3 + 1.9 * power) * pop
  c.scale(big, big)
  label(c, power < LIGHT ? 'טאח\u200f' : power < HEAVY ? 'בום!\u200f' : 'בּוּוּם!\u200f', 0, 0, '#c4321a')
  c.restore()
}
