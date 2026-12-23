import { drawLandscape, INK, type Scene } from '../../src/engine/scene'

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
