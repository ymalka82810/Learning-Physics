import { formatNumber as f } from '../questions/engine'
import { arrow, BLUE, drawLandscape, INK, label, RED, type Scene } from './scene'
import { drawThing } from './things'
import { drawDrone, drawPerson } from './vehicles'

/*
 * ציורים למשולשים, לרכיבים של וקטורים ולקפיצים. כמו בכל הציורים, כתוב עליהם רק מה שנתון, ומה שמחפשים הוא סימן שאלה.
 */

type Point = [number, number]

function line(c: CanvasRenderingContext2D, from: Point, to: Point, color = INK, width = 3, dashed = false) {
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = 'round'
  if (dashed) c.setLineDash([5, 5])
  c.beginPath()
  c.moveTo(...from)
  c.lineTo(...to)
  c.stroke()
  c.setLineDash([])
}

/** החלק של הדרך מ־from ל־to שכבר צויר */
const towards = (from: Point, to: Point, done: number): Point => [from[0] + (to[0] - from[0]) * done, from[1] + (to[1] - from[1]) * done]
const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** משולש ישר זווית: הזווית בפינה השמאלית למטה, והזווית הישרה מימין. כל צלע היא דבר אמיתי */
export function triangleScene(input: {
  label: string
  angle: number
  /** מה היתר: סולם שנשען על קיר, רמפה אל מרפסת, או קו הראייה אל צמרת */
  what: 'ladder' | 'ramp' | 'sight'
  /** מה כתוב ליד היתר, ליד הניצב האופקי וליד הניצב האנכי */
  long: string
  across: string
  up: string
}): Scene {
  const { what } = input
  return {
    duration: 3,
    revealUntil: 3,
    label: input.label,
    draw(c, { w, h, t, skins }) {
      const ground = h - 40
      drawLandscape(c, w, h, ground)
      const rise = Math.tan((input.angle * Math.PI) / 180)
      const base = Math.min(w - 150, (ground - 44) / rise)
      const a: Point = [(w - base) / 2, ground]
      const b: Point = [a[0] + base, ground]
      const top: Point = [b[0], ground - base * rise]
      if (what === 'sight') drawThing(c, 'tree', b[0], ground, skins, (ground - top[1]) / 60)
      else {
        c.fillStyle = what === 'ramp' ? '#c9b79a' : '#c9d3da'
        c.fillRect(b[0], top[1] - (what === 'ramp' ? 0 : 14), what === 'ramp' ? 46 : 16, ground - top[1] + (what === 'ramp' ? 0 : 14))
      }
      const end = towards(a, top, clamp(t))
      if (what === 'ladder') {
        line(c, a, end, '#8a5a2b', 4)
        line(c, [a[0] + 9, a[1]], [end[0] + 9, end[1]], '#8a5a2b', 4)
        const rungs = 7
        for (let i = 1; i < rungs; i++) {
          const at = towards(a, top, i / rungs)
          if (i / rungs <= t) line(c, at, [at[0] + 9, at[1]], '#8a5a2b', 2)
        }
      } else if (what === 'ramp') line(c, a, end, '#8a5a2b', 6)
      else {
        line(c, a, end, RED, 2, true)
        drawPerson(c, { x: a[0] - 8, ground, stride: 0 })
      }
      if (t > 1) line(c, a, towards(a, b, clamp(t - 1)), BLUE, 2.5, true)
      if (t > 1.5) line(c, b, towards(b, top, clamp(t - 1.5)), BLUE, 2.5, true)
      c.strokeStyle = INK
      c.lineWidth = 1.5
      c.strokeRect(b[0] - 9, ground - 9, 9, 9)
      c.beginPath()
      c.arc(a[0], a[1], 26, -(input.angle * Math.PI) / 180, 0)
      c.stroke()
      label(c, `${f(input.angle)}°`, a[0] + 44, ground - 8)
      label(c, input.long, (a[0] + top[0]) / 2 - 10, (a[1] + top[1]) / 2 - 8, INK, 'right')
      label(c, input.across, (a[0] + b[0]) / 2, ground + 22)
      label(c, input.up, b[0] + 20, (b[1] + top[1]) / 2, INK, 'left')
    },
  }
}

/** שני כוחות על ארגז במבט מלמעלה, או כוח אחד בחבל ושני הרכיבים שלו */
export function vectorScene(input: {
  label: string
  /** rope: כוח בחבל והרכיבים שלו. pull: שני עובדים מושכים. wind: רחפן ורוח בניצב */
  kind: 'rope' | 'pull' | 'wind'
  /** זווית הכוח השני (או החבל) מעל הכיוון האופקי */
  angle: number
  first: string
  second: string
  /** rope: מה כתוב ליד הרכיבים. pull ו־wind: מה כתוב ליד השקול */
  result: [string, string]
  /** wind: היחס בין הניצבים, לפי הנתונים */
  sides?: [number, number]
}): Scene {
  const { kind, result } = input
  const turn = (input.angle * Math.PI) / 180
  return {
    duration: 3,
    revealUntil: 3,
    label: input.label,
    draw(c, { w, h, t, skins }) {
      const grown = clamp(t)
      if (kind === 'rope') {
        const ground = h - 40
        drawLandscape(c, w, h, ground)
        const from: Point = [w * 0.32, ground - 22]
        const size = Math.min(w * 0.42, (from[1] - 26) / Math.max(0.3, Math.sin(turn)))
        const tip: Point = [from[0] + size * Math.cos(turn) * grown, from[1] - size * Math.sin(turn) * grown]
        drawThing(c, 'crate', from[0] - 24, ground, skins)
        drawPerson(c, { x: from[0] + size * Math.cos(turn) + 22, ground, stride: 0 })
        line(c, from, [from[0] + size * Math.cos(turn) + 14, from[1] - size * Math.sin(turn)], '#8a5a2b', 2)
        if (t > 1) {
          const k = clamp(t - 1)
          arrow(c, from[0], from[1], from[0] + size * Math.cos(turn) * k, from[1], BLUE)
          arrow(c, from[0], from[1], from[0], from[1] - size * Math.sin(turn) * k, BLUE)
          line(c, tip, [tip[0], from[1]], BLUE, 1.5, true)
          line(c, tip, [from[0], tip[1]], BLUE, 1.5, true)
        }
        arrow(c, from[0], from[1], tip[0], tip[1], RED)
        label(c, input.first, tip[0] + 6, tip[1] - 8, RED, 'left')
        label(c, `${f(input.angle)}°`, from[0] + 40, from[1] - 6)
        if (t > 1) {
          label(c, result[0], from[0] + (size * Math.cos(turn)) / 2, from[1] + 17, BLUE)
          label(c, result[1], from[0] - 8, from[1] - (size * Math.sin(turn)) / 2 - 8, BLUE, 'right')
        }
        return
      }
      // מבט מלמעלה: מזרח ימינה וצפון למעלה
      c.fillStyle = kind === 'wind' ? '#bfe3f5' : '#dcefd2'
      c.fillRect(0, 0, w, h)
      label(c, 'צפון', 30, 22)
      arrow(c, 30, 48, 30, 28, INK)
      const from: Point = [w * 0.2, h - 44]
      const size = Math.min(w * 0.34, h - 90)
      const [east, north] = input.sides ?? [1, 1]
      const scale = kind === 'wind' ? Math.min((w * 0.55) / east, (h - 90) / north) : 0
      const one: Point = kind === 'wind' ? [from[0] + east * scale * grown, from[1]] : [from[0] + size * grown, from[1]]
      const two: Point = kind === 'wind' ? [from[0], from[1] - north * scale * grown] : [from[0] + size * Math.cos(turn) * grown, from[1] - size * Math.sin(turn) * grown]
      if (t > 1) {
        const k = clamp(t - 1)
        const corner: Point = [one[0] + two[0] - from[0], two[1]]
        line(c, one, corner, INK, 1.5, true)
        line(c, two, corner, INK, 1.5, true)
        arrow(c, from[0], from[1], from[0] + (corner[0] - from[0]) * k, from[1] + (corner[1] - from[1]) * k, BLUE)
        label(c, result[0], corner[0] + 6, corner[1] - 6, BLUE, 'left')
      }
      arrow(c, from[0], from[1], one[0], one[1], RED)
      arrow(c, from[0], from[1], two[0], two[1], RED)
      label(c, input.first, (from[0] + one[0]) / 2 + 20, from[1] + 24, RED)
      label(c, input.second, two[0] - 8, two[1] - 8, RED, 'right')
      if (kind === 'wind') drawDrone(c, { x: from[0], y: from[1] })
      else {
        label(c, `${f(input.angle)}°`, from[0] + 40, from[1] - 8)
        drawThing(c, 'crate', from[0] - 16, from[1] + 20, skins, 0.8)
        drawThing(c, 'worker', one[0] + 14, one[1] + 20, skins, 0.8)
        drawThing(c, 'worker', two[0] + 14, two[1] + 14, skins, 0.8)
      }
    },
  }
}

function coil(c: CanvasRenderingContext2D, x: number, top: number, bottom: number) {
  const turns = 9
  const step = (bottom - top - 16) / turns
  c.strokeStyle = INK
  c.lineWidth = 2.5
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(x, top)
  c.lineTo(x, top + 8)
  for (let i = 0; i < turns; i++) c.lineTo(x + (i % 2 ? -12 : 12), top + 8 + step * (i + 0.5))
  c.lineTo(x, bottom - 8)
  c.lineTo(x, bottom)
  c.stroke()
}

/** קפיץ תלוי. משקולת מותחת אותו, או (hand) יד שמושכת אותו ימינה מהקיר */
export function springScene(input: {
  label: string
  /** כתוב ליד הקפיץ, ליד ההתארכות, ועל המשקולת או ליד היד */
  k: string
  stretch: string
  load: string
  /** מאוזן: מושכים ביד, ולא תולים */
  hand?: boolean
  /** בתוך מעלית שמאיצה למעלה, ומה כתוב ליד החץ */
  lift?: string
}): Scene {
  const { hand, lift } = input
  return {
    duration: 3,
    revealUntil: 3,
    label: input.label,
    draw(c, { w, h, t, skins }) {
      c.fillStyle = '#fbfaf5'
      c.fillRect(0, 0, w, h)
      // נמתח, ומתנדנד מעט עד שנרגע
      const settle = 1 - Math.exp(-2.5 * t) * Math.cos(7 * t)
      if (hand) {
        const y = h / 2 + 10
        const natural = w * 0.34
        const extra = w * 0.2
        const end = 24 + natural + extra * settle
        c.fillStyle = '#c9d3da'
        c.fillRect(8, y - 40, 16, 80)
        c.save()
        c.translate(24, y)
        c.rotate(-Math.PI / 2)
        coil(c, 0, 0, end - 24)
        c.restore()
        drawPerson(c, { x: end + 14, ground: y + 26, stride: 0 })
        arrow(c, end, y - 26, end + 46, y - 26, RED)
        label(c, input.load, end + 20, y - 36, RED)
        line(c, [24 + natural, y + 16], [24 + natural, y + 46], INK, 1.5, true)
        line(c, [end, y + 16], [end, y + 46], INK, 1.5, true)
        arrow(c, 24 + natural, y + 40, end, y + 40, BLUE)
        label(c, input.stretch, 24 + natural + extra / 2, y + 62, BLUE)
        label(c, input.k, 24 + natural / 2, y - 22)
        return
      }
      const x = w / 2
      const natural = h * 0.34
      const extra = h * 0.2
      const end = 18 + natural + extra * settle
      if (lift) {
        c.strokeStyle = INK
        c.lineWidth = 3
        c.strokeRect(x - 90, 10, 180, h - 20)
        arrow(c, x + 120, h * 0.7, x + 120, h * 0.3, BLUE)
        label(c, lift, x + 120, h * 0.7 + 22, BLUE)
      }
      c.fillStyle = '#c9d3da'
      c.fillRect(x - 46, 8, 92, 10)
      coil(c, x, 18, end)
      drawThing(c, 'weight', x, end + 22, skins, 1.3)
      label(c, input.load, x + 24, end + 16, INK, 'left')
      line(c, [x - 46, 18 + natural], [x - 14, 18 + natural], INK, 1.5, true)
      line(c, [x - 46, end], [x - 14, end], INK, 1.5, true)
      arrow(c, x - 36, 18 + natural, x - 36, end, BLUE)
      label(c, input.stretch, x - 46, 18 + natural + extra / 2 + 5, BLUE, 'right')
      label(c, input.k, x + 24, 18 + natural / 2, INK, 'left')
    },
  }
}
