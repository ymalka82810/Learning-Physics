import { drawLandscape, INK, type Scene } from '../../src/engine/scene'
import { drawPlane, drawTruck, TRUCK_LENGTH } from '../../src/engine/vehicles'

type Point = readonly [number, number]

/**
 * כמה גופים במישור, במטרים: x ימינה ו־y למעלה. אותו קנה מידה בשני הכיוונים אינו נדרש.
 * lines הם משטחים קבועים (גג, מדרגות, פני מים). לא כתוב בציור אף מספר, ולכן הוא לא מגלה תשובה.
 */
export function pathScene(o: {
  label: string
  duration: number
  width: number
  height: number
  bodies: ((t: number) => Point)[]
  lines?: Point[][]
  reveal?: number
}): Scene {
  return {
    duration: o.duration,
    revealUntil: o.duration * (o.reveal ?? 0.35),
    label: o.label,
    draw(c, { w, h, t }) {
      const ground = h - 28
      drawLandscape(c, w, h, ground)
      const px = (x: number) => 24 + (x / Math.max(1e-9, o.width)) * (w - 48)
      const py = (y: number) => ground - 8 - (y / Math.max(1e-9, o.height)) * (ground - 36)
      c.strokeStyle = INK
      c.lineWidth = 3
      for (const line of o.lines ?? []) {
        c.beginPath()
        line.forEach(([x, y], i) => (i ? c.lineTo(px(x), py(y)) : c.moveTo(px(x), py(y))))
        c.stroke()
      }
      o.bodies.forEach((body, i) => {
        const dot = (time: number, size: number, alpha: number) => {
          const [x, y] = body(time)
          c.globalAlpha = alpha
          c.fillStyle = i ? '#0a5cbd' : '#c4321a'
          c.beginPath()
          c.arc(px(x), py(y), size, 0, Math.PI * 2)
          c.fill()
          c.globalAlpha = 1
        }
        // סימנים כל פרק זמן שווה
        for (let k = 0; (k * o.duration) / 10 < t; k++) dot((k * o.duration) / 10, 4, 0.35)
        dot(t, 9, 1)
      })
    },
  }
}

/**
 * מטוס שטס אופקית ומשחרר חבילה, ומתחתיו משאית שנוסעת לאותו כיוון. החבילה פוגשת את המשאית בסוף.
 * at: מקום החבילה והמשאית במטרים ברגע t, מנקודת השחרור.
 */
export function airdropScene(o: {
  label: string
  duration: number
  height: number
  plane: (t: number) => number
  drop: (t: number) => number
  truck: (t: number) => number
}): Scene {
  return {
    duration: o.duration,
    revealUntil: o.duration * 0.35,
    label: o.label,
    draw(c, { w, h, t, skins }) {
      const ground = h - 28
      const top = 46
      drawLandscape(c, w, h, ground)
      const end = o.plane(o.duration)
      const px = (x: number) => 46 + (x / Math.max(1e-9, end)) * (w - 100)
      const py = (y: number) => ground - (y / o.height) * (ground - top)
      drawTruck(c, { x: px(o.truck(t)) + TRUCK_LENGTH / 2, ground, skins })
      drawPlane(c, { x: px(o.plane(t)), y: py(o.height), skins })
      const parcel = (time: number, size: number) => {
        c.fillStyle = '#c4321a'
        c.fillRect(px(o.plane(time)) - size / 2, py(o.drop(time)) - size / 2, size, size)
      }
      // סימנים כל פרק זמן שווה
      for (let k = 1; (k * o.duration) / 10 < t; k++) parcel((k * o.duration) / 10, 5)
      // בסוף החבילה נחה על גג המשאית, ולא בתוכה
      c.fillStyle = '#c4321a'
      c.strokeStyle = INK
      c.lineWidth = 2
      const y = Math.min(py(o.drop(t)), ground - 42)
      c.fillRect(px(o.plane(t)) - 7, y - 12, 14, 12)
      c.strokeRect(px(o.plane(t)) - 7, y - 12, 14, 12)
    },
  }
}

/**
 * ארגזים צמודים שנעים יחד. front צמוד לדופן הקדמית של הגדול: באוויר כשמוגדר raised.
 * כתובים עליהם רק נתונים מהשאלה.
 */
export function touchingScene(o: { label: string; back: string; front: string; force: string; raised?: boolean; fromFront?: boolean }): Scene {
  return {
    duration: 3,
    revealUntil: 3,
    label: o.label,
    draw(c, { w, h, t }) {
      const ground = h - 36
      drawLandscape(c, w, h, ground)
      // הרקע זז אחורה בקצב הולך וגדל, כאילו הארגזים מאיצים
      c.fillStyle = INK
      const way = o.fromFront ? -1 : 1
      for (let i = 0; i < 9; i++) c.fillRect((((i * 48 - way * 12 * t * t) % 432) + 432) % 432 - 40, ground + 10, 18, 3)
      const box = (x: number, y: number, width: number, height: number, text: string) => {
        c.fillStyle = '#c08a45'
        c.fillRect(x, y, width, height)
        c.strokeStyle = INK
        c.lineWidth = 2
        c.strokeRect(x, y, width, height)
        c.fillStyle = INK
        c.font = 'bold 14px sans-serif'
        c.textAlign = 'center'
        c.fillText(text, x + width / 2, y + height / 2 + 5)
      }
      c.direction = 'ltr'
      const back = { x: w * 0.32, width: 90, height: 66 }
      // עגלה עומדת על גלגלים, וארגזים ישר על הרצפה
      const bottom = o.raised ? ground - 6 : ground
      box(back.x, bottom - back.height, back.width, back.height, o.back)
      box(back.x + back.width, bottom - (o.raised ? 58 : 46), 48, o.raised ? 34 : 46, o.front)
      c.fillStyle = INK
      for (const wheel of o.raised ? [back.x + 18, back.x + back.width - 18] : []) {
        c.beginPath()
        c.arc(wheel, ground - 6, 6, 0, Math.PI * 2)
        c.fill()
      }
      // חץ הכוח דוחף את הארגז האחורי, או את הקדמי מהצד השני
      const y = bottom - (o.fromFront ? 23 : back.height / 2)
      const tip = o.fromFront ? back.x + back.width + 50 : back.x - 2
      c.strokeStyle = c.fillStyle = '#c4321a'
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(tip - way * 68, y)
      c.lineTo(tip - way * 8, y)
      c.stroke()
      c.beginPath()
      c.moveTo(tip, y)
      c.lineTo(tip - way * 12, y - 7)
      c.lineTo(tip - way * 12, y + 7)
      c.fill()
      c.font = 'bold 14px sans-serif'
      c.textAlign = 'center'
      c.fillText(o.force, tip - way * 38, y - 10)
    },
  }
}
