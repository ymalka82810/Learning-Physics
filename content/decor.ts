import { drawThing, SIZE, type ThingName } from '../src/engine/things'
import type { Around } from '../src/engine/scenes'

/*
 * עזרים להצבת החפצים שהשאלה מזכירה בתוך ציור קיים. חפץ אחד: [שם, מקום, הזזה בפיקסלים, גודל].
 */

type Mark = [name: ThingName, at: number, shift?: number, scale?: number]

/** לציור תנועה: at במטרים על הסרגל */
export const along = (...marks: Mark[]) => (c: CanvasRenderingContext2D, view: Around & { x: (meter: number) => number }) => {
  for (const [name, at, shift = 0, scale = 1] of marks) {
    // חפץ שלם נשאר בתוך הציור, גם כשהמקום שלו בקצה
    const half = (SIZE[name][0] * scale) / 2 + 2
    const x = Math.max(half, Math.min(view.w - half, view.x(at) + shift))
    drawThing(c, name, x, view.ground, view.skins, scale)
  }
}

/** לציור כוחות: at בפיקסלים ממרכז הגופים */
export const beside = (...marks: Mark[]) => (c: CanvasRenderingContext2D, view: Around & { cx: number }) => {
  for (const [name, at, shift = 0, scale = 1] of marks) drawThing(c, name, view.cx + at + shift, view.ground, view.skins, scale)
}

/** לכביש שמעל גרף: at הוא 0 בהתחלה ו־1 בסוף */
export const onRoad = (...marks: Mark[]) => (c: CanvasRenderingContext2D, view: Around & { from: number; to: number }) => {
  for (const [name, at, shift = 0, scale = 0.7] of marks)
    drawThing(c, name, view.from + at * (view.to - view.from) + shift, view.ground, view.skins, scale)
}

/** משטח של משאית מתחת לארגז שבמרכז ציור כוחות */
export function truckBed(c: CanvasRenderingContext2D, { cx, ground }: { cx: number; ground: number }) {
  c.fillStyle = '#8fa1ad'
  c.fillRect(cx - 52, ground, 104, 10)
  c.fillStyle = '#0a5cbd'
  c.beginPath()
  c.roundRect(cx + 56, ground - 30, 32, 40, [6, 14, 3, 0])
  c.fill()
  c.fillStyle = '#eaf7fb'
  c.fillRect(cx + 70, ground - 23, 13, 12)
  c.fillStyle = '#0d2438'
  for (const x of [cx - 34, cx - 8, cx + 72]) {
    c.beginPath()
    c.arc(x, ground + 18, 9, 0, Math.PI * 2)
    c.fill()
  }
}

/** עץ שנשבר לאט בזמן שהמכונית מתקרבת, וקורס על הכביש רק אחרי שהיא עברה. at במטרים, duration משך האירוע */
export const collapsingTree = (at: number, duration: number) =>
  (c: CanvasRenderingContext2D, view: Around & { x: (meter: number) => number }) => {
    const done = view.t / duration
    const fall = Math.max(0, (done - 0.75) / 0.25)
    const lean = 0.12 + 0.18 * Math.min(1, done / 0.75) + 0.03 * Math.sin(done * 40) * (1 - fall)
    drawThing(c, 'tree', view.x(at), view.ground, view.skins, 1.4, -(lean + (Math.PI / 2 - 0.12 - lean) * fall * fall))
  }
