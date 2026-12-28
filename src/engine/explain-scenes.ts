import { formatNumber as f } from '../questions/engine'
import { body, track } from './circle'
import { arrow, BLUE, drawLandscape, INK, label, RED, type Scene } from './scene'
import { drawThing, type ThingName } from './things'

/* ציורים להסברים שבדף הנוסחאות: משולש, מפגש, קפיץ, רדיאנים, מערכת מסתובבת ומהירות רדיאלית. */

type C = CanvasRenderingContext2D
const rad = (degrees: number) => (degrees * Math.PI) / 180

function paper(c: C, w: number, h: number) {
  c.fillStyle = '#f4f8fb'
  c.fillRect(0, 0, w, h)
}

function line(c: C, x1: number, y1: number, x2: number, y2: number, color = INK, width = 2, dashed = false) {
  c.save()
  c.strokeStyle = color
  c.lineWidth = width
  if (dashed) c.setLineDash([6, 5])
  c.beginPath()
  c.moveTo(x1, y1)
  c.lineTo(x2, y2)
  c.stroke()
  c.restore()
}

function dot(c: C, x: number, y: number, r = 5, color = INK) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fill()
}

/** משולש ישר זווית: היתר, ושני הניצבים שנבנים אחד אחרי השני */
export function triangleScene(o: { label: string; angle: number; side: number; names: [hyp: string, adj: string, opp: string] }): Scene {
  return {
    duration: 3,
    revealUntil: 3,
    label: o.label,
    draw(c, { w, h, t }) {
      paper(c, w, h)
      const a = rad(o.angle)
      // תמיד באותו קנה מידה לפי היתר, כדי שהזווית תשנה את הצורה ולא את הגודל
      const size = Math.min(w - 120, h - 60) * (0.55 + 0.45 * Math.min(1, o.side / 100))
      const [x0, y0] = [(w - size * Math.cos(a)) / 2 - 10, h - 30]
      const [x1, y1] = [x0 + size * Math.cos(a), y0 - size * Math.sin(a)]
      const grown = Math.min(1, t)
      arrow(c, x0, y0, x0 + (x1 - x0) * grown, y0 + (y1 - y0) * grown, RED)
      if (t > 1) arrow(c, x0, y0, x0 + (x1 - x0) * Math.min(1, t - 1), y0, BLUE)
      if (t > 2) {
        arrow(c, x1, y0, x1, y0 - (y0 - y1) * Math.min(1, t - 2), BLUE)
        line(c, x1 - 10, y0 - 10, x1, y0 - 10)
        line(c, x1 - 10, y0 - 10, x1 - 10, y0)
      }
      c.strokeStyle = INK
      c.lineWidth = 1.5
      c.beginPath()
      c.arc(x0, y0, 26, -a, 0)
      c.stroke()
      label(c, `${o.angle}°`, x0 + 44, y0 - 6)
      label(c, o.names[0], (x0 + x1) / 2 - 8, (y0 + y1) / 2 - 8, RED, 'right')
      if (t >= 2) label(c, o.names[1], (x0 + x1) / 2, y0 + 20, BLUE)
      if (t >= 3) label(c, o.names[2], x1 + 8, (y0 + y1) / 2, BLUE, 'left')
    },
  }
}

/** שתי מכוניות שנוסעות זו לקראת זו, עד שנפגשות */
export function meetScene(o: { label: string; d: number; v1: number; v2: number }): Scene {
  const meet = o.d / (o.v1 + o.v2)
  return {
    duration: meet,
    revealUntil: meet,
    label: o.label,
    draw(c, { w, h, t, skins }) {
      const ground = h - 34
      drawLandscape(c, w, h, ground)
      const [from, to] = [30, w - 30]
      const x = (m: number) => from + ((to - from) * m) / o.d
      const time = Math.min(t, meet)
      line(c, x(o.v1 * meet), ground - 60, x(o.v1 * meet), ground, RED, 1.5, true)
      drawThing(c, 'car', x(o.v1 * time) - 14, ground, skins, 0.8)
      c.save()
      c.translate(x(o.d - o.v2 * time) + 14, ground)
      c.scale(-1, 1)
      drawThing(c, 'car', 0, 0, skins, 0.8)
      c.restore()
      label(c, `${f(o.v1)} m/s →`, x(0) - 16, 20, BLUE, 'left')
      label(c, `← ${f(o.v2)} m/s`, x(o.d) + 16, 20, BLUE, 'right')
      label(c, `t = ${f(time)} s`, w / 2, 40)
      label(c, `d = ${f(o.d)} m`, w / 2, ground + 22)
    },
  }
}

/** קפיץ תלוי: באורך הרפוי, ומתוח אחרי שתלו עליו משקולת */
export function springScene(o: { label: string; stretch: number; max: number; force: string }): Scene {
  return {
    duration: 2,
    revealUntil: 2,
    label: o.label,
    draw(c, { w, h, t }) {
      paper(c, w, h)
      const top = 16
      const rest = h * 0.34
      const extra = ((h - rest - 80) * o.stretch) / o.max
      const spring = (x: number, length: number) => {
        c.strokeStyle = INK
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(x, top)
        for (let i = 1; i <= 14; i++) c.lineTo(x + (i % 2 ? 10 : -10), top + (length * i) / 15)
        c.lineTo(x, top + length)
        c.stroke()
      }
      c.fillStyle = INK
      c.fillRect(w * 0.18, top - 6, w * 0.64, 6)
      const grown = Math.min(1, t)
      spring(w * 0.32, rest)
      spring(w * 0.66, rest + extra * grown)
      const bottom = top + rest + extra * grown
      c.fillStyle = '#b98d48'
      c.fillRect(w * 0.66 - 16, bottom, 32, 24)
      line(c, w * 0.32 - 26, top + rest, w * 0.66 + 34, top + rest, BLUE, 1.5, true)
      label(c, 'Δℓ', w * 0.66 + 44, top + rest + (extra * grown) / 2 + 5, BLUE)
      if (grown === 1) {
        arrow(c, w * 0.66 - 30, bottom + 12, w * 0.66 - 30, bottom - 28, RED)
        label(c, o.force, w * 0.66 - 40, bottom - 4, RED, 'right')
      }
    },
  }
}

/** רדיאן: מניחים את הרדיוס על ההיקף, פעם אחרי פעם */
export function radianScene(o: { label: string; angle: number; R: number }): Scene {
  return {
    duration: 4,
    revealUntil: 4,
    loop: true,
    label: o.label,
    draw(c, { w, h, t }) {
      paper(c, w, h)
      const r = Math.min(w * 0.3, h / 2 - 26)
      const at = { x: w / 2, y: h / 2 + 6, radius: r }
      track(c, at, 'arm', true)
      const shown = o.angle * Math.min(1, t / 3)
      // כל רדיאן בצבע אחר, ואורך כל קטע כזה הוא בדיוק הרדיוס
      for (let k = 0; k < shown; k++) {
        const end = Math.min(shown, k + 1)
        c.strokeStyle = k % 2 ? BLUE : RED
        c.lineWidth = 7
        c.beginPath()
        c.arc(at.x, at.y, r, -end, -k)
        c.stroke()
        if (end === k + 1) label(c, String(k + 1), at.x + (r + 14) * Math.cos(k + 0.5), at.y - (r + 14) * Math.sin(k + 0.5) + 5, k % 2 ? BLUE : RED)
      }
      line(c, at.x, at.y, at.x + r, at.y)
      line(c, at.x, at.y, at.x + r * Math.cos(shown), at.y - r * Math.sin(shown))
      label(c, `R = ${f(o.R)} m`, at.x + r / 2, at.y + 18)
      label(c, `θ = ${f(o.angle)} rad`, 8, 18, INK, 'left')
      if (t >= 3) label(c, `Δs = ${f(o.R * o.angle)} m`, 8, 38, RED, 'left')
    },
  }
}

/** משטח מסתובב משתי נקודות מבט: מהקרקע הכדור שהשתחרר ממשיך ישר, ומעל המשטח נדמה שהוא נדחף החוצה */
export function rotatingScene(o: { label: string; omega: number }): Scene {
  // משחררים אחרי שנייה, ורואים עוד שתי שניות
  const release = 1
  return {
    duration: 2.1,
    revealUntil: 2.1,
    loop: true,
    label: o.label,
    draw(c, { w, h, t }) {
      paper(c, w, h)
      const r = Math.min(w / 4 - 22, h * 0.18)
      const cy = h / 2 + 8
      const free = Math.max(0, t - release)
      /** המקום ביחס לקרקע: על המעגל עד השחרור, ואחריו בקו ישר בכיוון המשיק */
      const ground = (time: number): [number, number] => {
        const a = o.omega * Math.min(time, release)
        const s = r * o.omega * Math.max(0, time - release)
        return [r * Math.cos(a) - s * Math.sin(a), r * Math.sin(a) + s * Math.cos(a)]
      }
      const turned = (time: number): [number, number] => {
        const [x, y] = ground(time)
        const a = -o.omega * time
        return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
      }
      for (const [cx, point, title] of [
        [w * 0.75, ground, 'מהקרקע'],
        [w * 0.25, turned, 'מעל המשטח'],
      ] as const) {
        c.save()
        c.beginPath()
        c.rect(cx - w / 4 + 2, 0, w / 2 - 4, h)
        c.clip()
        track(c, { x: cx, y: cy, radius: r }, 'arm', true)
        c.strokeStyle = RED
        c.lineWidth = 2.5
        c.beginPath()
        for (let i = 0; i <= 40; i++) {
          const [x, y] = point(release + (free * i) / 40)
          c.lineTo(cx + x, cy - y)
        }
        if (free > 0) c.stroke()
        const [x, y] = point(t)
        if (free === 0) line(c, cx, cy, cx + x, cy - y)
        dot(c, cx + x, cy - y, 8, RED)
        c.restore()
        label(c, title, cx, 18)
      }
      line(c, w / 2, 8, w / 2, h - 8, '#c5d3dc', 1)
      label(c, free > 0 ? 'החוט נקרע' : 'קשור בחוט', w / 2, h - 8, INK)
    },
  }
}

/** גוף שמסתובב ותוך כדי כך מתרחק מהמרכז: רכיב לאורך הרדיוס ורכיב בניצב לו */
export function radialScene(o: { label: string; out: number; omega: number }): Scene {
  return {
    duration: 4,
    revealUntil: 4,
    loop: true,
    label: o.label,
    draw(c, { w, h, t }) {
      paper(c, w, h)
      const [cx, cy] = [w / 2, h / 2 + 4]
      const R = (time: number) => 1 + o.out * time
      const scale = (h / 2 - 16) / Math.max(3, R(4))
      const point = (time: number): [number, number] => [cx + scale * R(time) * Math.cos(o.omega * time), cy - scale * R(time) * Math.sin(o.omega * time)]
      c.strokeStyle = INK
      c.lineWidth = 1.5
      c.setLineDash([4, 4])
      c.beginPath()
      for (let i = 0; i <= 80; i++) c.lineTo(...point((t * i) / 80))
      c.stroke()
      c.setLineDash([])
      const [x, y] = point(t)
      const a = o.omega * t
      line(c, cx, cy, x, y, '#7c8b96')
      dot(c, cx, cy, 3.5)
      const out = 18 * o.out
      const side = 10 * o.omega * R(t)
      arrow(c, x, y, x + out * Math.cos(a), y - out * Math.sin(a), BLUE)
      arrow(c, x, y, x - side * Math.sin(a), y - side * Math.cos(a), RED)
      dot(c, x, y, 7)
      label(c, 'מהירות רדיאלית', w - 8, 18, BLUE, 'right')
      label(c, 'מהירות משיקית', w - 8, 38, RED, 'right')
      label(c, `R = ${f(Math.round(R(t) * 10) / 10)} m`, 8, 18, INK, 'left')
    },
  }
}

const PURPLE = '#6d2fa8'
const GREEN = '#14703f'
const number = (x: number) => f(Math.round(x * 10) / 10 || 0)

export interface Orbit {
  label: string
  /** במטרים */
  R: number
  /** הזווית שעברו עד הרגע t, ברדיאנים */
  angle: (t: number) => number
  /** כמה שניות נמשכת ההדגמה. בסופה היא מתחילה מחדש */
  duration: number
  who?: ThingName
  link?: 'rope' | 'arm' | 'road'
  /** נקודה שנייה בחצי הרדיוס, שמסתובבת יחד: אותה ω ומהירות אחרת */
  inner?: boolean
  /** החץ אל המרכז */
  towards?: 'תאוצה' | 'כוח' | 'חיכוך'
  /** החץ לאורך המשיק, כשגם גודל המהירות משתנה */
  along?: boolean
  /** מספרים שמתעדכנים תוך כדי תנועה */
  readout: (now: { t: number; angle: number; v: number; omega: number }) => string[]
}

/** סיבוב אחד שלם לפחות. סיבובים קצרים חוזרים, כדי שיהיה זמן לראות */
export const turnsFor = (period: number) => period * Math.max(1, Math.ceil(4 / period))

/** גוף שמסתובב: הרדיוס מסתובב איתו, הזווית שעברו נצבעת, והחצים משתנים בזמן אמת */
export function orbitScene(o: Orbit): Scene {
  return {
    duration: o.duration,
    revealUntil: o.duration,
    loop: true,
    label: o.label,
    draw(c, { w, h, t, skins }) {
      paper(c, w, h)
      const r = Math.max(40, Math.min(w * 0.27, h / 2 - 36))
      const [cx, cy] = [w / 2, h / 2 + 4]
      const start = -Math.PI / 2
      const swept = o.angle(t)
      const now = start + swept
      // נגזרת מספרית. בסוף ההדגמה מסתכלים אחורה, כדי לא לצאת מהזמן שלה
      const step = 0.001
      const from = Math.min(t, o.duration - step)
      const omega = (o.angle(from + step) - o.angle(from)) / step
      const v = omega * o.R
      const at = (radius: number, a: number): [number, number] => [cx + radius * Math.cos(a), cy - radius * Math.sin(a)]

      // הזווית של הסיבוב הנוכחי
      // בסוף סיבוב שלם העיגול כולו צבוע, ולא ריק
      const turn = swept - Math.PI * 2 * Math.max(0, Math.ceil(swept / (Math.PI * 2) - 1e-6) - 1)
      c.fillStyle = 'rgb(10 92 189 / 0.13)'
      c.beginPath()
      c.moveTo(cx, cy)
      c.arc(cx, cy, r, -start, -(start + turn), true)
      c.fill()
      track(c, { x: cx, y: cy, radius: r }, o.link, true)
      c.strokeStyle = BLUE
      c.lineWidth = 5
      c.beginPath()
      c.arc(cx, cy, r, -start, -(start + turn), true)
      c.stroke()
      line(c, cx, cy, ...at(r, start), '#7c8b96', 1.5, true)
      line(c, cx, cy, ...at(r, now), INK, 2.5)

      const speedArrow = (radius: number, speed: number, color: string) => {
        const [x, y] = at(radius, now)
        const size = 14 + 40 * Math.min(1, speed / 20)
        if (speed > 0.01) arrow(c, x, y, x - size * Math.sin(now), y - size * Math.cos(now), color)
      }
      if (o.inner) {
        const [x, y] = at(r / 2, now)
        track(c, { x: cx, y: cy, radius: r / 2 }, 'arm', true)
        speedArrow(r / 2, v / 2, GREEN)
        dot(c, x, y, 7, GREEN)
      }
      const [x, y] = at(r, now)
      body(c, o.who ?? 'ball', x, y, now, skins)
      if (o.towards) {
        const size = 12 + Math.min(r - 22, 44) * Math.min(1, (v * omega) / 20)
        arrow(c, x, y, x - size * Math.cos(now), y + size * Math.sin(now), PURPLE)
      }
      speedArrow(r, v, RED)
      if (o.along) {
        const a = (o.angle(from + step * 2 > o.duration ? o.duration : from + step * 2) - 2 * o.angle(from + step) + o.angle(from)) / (step * step)
        const size = 12 + 34 * Math.min(1, Math.abs(a * o.R) / 6)
        const [bx, by] = at(r + 14, now)
        arrow(c, bx, by, bx - size * Math.sin(now), by - size * Math.cos(now), GREEN)
      }

      for (const [i, text] of o.readout({ t, angle: swept, v, omega }).entries()) label(c, text, 8, 20 + 30 * i, INK, 'left')
      label(c, `R = ${number(o.R)} m`, 8, h - 10, BLUE, 'left')
      const legend: [string, string][] = [
        ['מהירות', RED],
        ...(o.towards ? [[o.towards, PURPLE] as [string, string]] : []),
        ...(o.along ? [['משיקית', GREEN] as [string, string]] : []),
      ]
      for (const [i, [text, color]] of legend.entries()) label(c, text, w - 8, 18 + 20 * i, color, 'right')
    },
  }
}

export interface Vertical {
  label: string
  R: number
  /** v² חלקי g·R: כמה המהירות גדולה ביחס למה שדרוש בראש */
  ratio: number
  /** איפה עוצרים, ברדיאנים מהתחתית */
  stop: number
  /** הכוח של המסלול או החוט. בלעדיו מוצג הרכיב המשיקי של המשקל */
  support?: 'N' | 'T'
}

/** מעגל אנכי במהירות קבועה: הגוף עושה סיבוב שלם, הכוחות משתנים איתו, והוא עוצר בנקודה שעליה מדברים */
export function verticalScene(o: Vertical): Scene {
  return {
    duration: 4,
    revealUntil: 4,
    loop: true,
    label: o.label,
    draw(c, { w, h, t, skins }) {
      paper(c, w, h)
      const r = Math.max(34, Math.min(w * 0.27, h / 2 - 42))
      const [cx, cy] = [w / 2, h / 2]
      // φ נמדדת מהתחתית, נגד כיוון השעון
      const phi = o.stop - Math.PI * 2 * (1 - Math.min(1, t / 4))
      const now = phi - Math.PI / 2
      const [x, y] = [cx + r * Math.cos(now), cy - r * Math.sin(now)]
      track(c, { x: cx, y: cy, radius: r }, o.support === 'T' ? 'arm' : 'road', o.support !== 'N')
      line(c, cx, cy, x, y, INK, 2)
      line(c, cx, cy, cx, cy + r, '#7c8b96', 1.5, true)
      body(c, 'ball', x, y, now, skins)
      label(c, `R = ${number(o.R)} m`, 8, 18, BLUE, 'left')
      const weight = 34
      const side = o.support ? 10 : 0
      arrow(c, x - side, y, x - side, y + weight, BLUE)
      label(c, 'mg', x - side - 6, y + weight, BLUE, 'right')
      if (o.support) {
        const part = o.ratio + Math.cos(phi)
        const size = weight * Math.min(2.2, Math.max(0, part))
        const [sx, sy] = [x + side, y]
        arrow(c, sx, sy, sx - size * Math.cos(now), sy + size * Math.sin(now), RED)
        if (size >= 4) label(c, o.support, sx - (size + 12) * Math.cos(now), sy + (size + 12) * Math.sin(now) + 5, RED)
        label(c, `${o.support} = ${number(Math.max(0, part))} mg`, 8, 40, RED, 'left')
      } else {
        // הרכיב של המשקל שלאורך המשיק: בעלייה הוא מאט, ובירידה מאיץ
        const size = -weight * Math.sin(phi)
        arrow(c, x, y, x - size * Math.sin(now), y - size * Math.cos(now), PURPLE)
        label(c, `θ = ${number((o.stop * 180 * Math.min(1, t / 4)) / Math.PI)}°`, 8, 40, INK, 'left')
        label(c, 'g sinθ', w - 8, 18, PURPLE, 'right')
      }
    },
  }
}

/** מכונית שעולה על גבעה עגולה ועוצרת בראשה */
export function hillScene(o: { label: string; R: number; ratio: number }): Scene {
  return {
    duration: 3,
    revealUntil: 3,
    loop: true,
    label: o.label,
    draw(c, { w, h, t, skins }) {
      paper(c, w, h)
      const radius = w * 0.62
      const [cx, cy] = [w / 2, h * 0.52 + radius]
      c.fillStyle = '#c9dcbb'
      c.beginPath()
      c.arc(cx, cy, radius, 0, Math.PI * 2)
      c.fill()
      const off = 0.6 * (1 - Math.min(1, t / 3))
      const [x, y] = [cx - radius * Math.sin(off), cy - radius * Math.cos(off)]
      c.save()
      c.translate(x, y)
      c.rotate(-off)
      drawThing(c, 'car', 0, 0, skins)
      c.restore()
      const weight = 44
      const part = Math.max(0, Math.cos(off) - o.ratio)
      const middle = y - 12
      arrow(c, x - 8, middle, x - 8, middle + weight, BLUE)
      label(c, 'mg', x - 16, middle + weight, BLUE, 'right')
      arrow(c, x + 8, middle, x + 8 - weight * part * Math.sin(off), middle - weight * part * Math.cos(off), RED)
      label(c, 'N', x + 20, middle - weight * part, RED, 'left')
      label(c, `R = ${number(o.R)} m`, 8, 18, BLUE, 'left')
      label(c, `N = ${number(part)} mg`, 8, 40, RED, 'left')
    },
  }
}
