import type { ReactNode } from 'react'
import { written } from '../../shared/notation'

/** כמה זמן הסצנה רצה, בשניות */
export const LENGTH = 3
/** גובה הרצפה בציור, שגודלו 320 על 200 */
export const FLOOR = 160

/** החלק שעבר בין שני רגעים, מ־0 עד 1 */
export const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)))
/** תזוזה במהירות התחלתית v ובתאוצה a */
export const moved = (v: number, a: number, t: number) => v * t + (a * t * t) / 2

type Color = 'red' | 'blue' | 'green'

/** חץ של וקטור. חץ קצר מדי לא מצויר, כמו כוח ששווה לאפס. */
export function Arrow({ x, y, dx = 0, dy = 0, color = 'red', label }: { x: number; y: number; dx?: number; dy?: number; color?: Color; label?: string }) {
  const length = Math.hypot(dx, dy)
  if (length < 4) return null
  const head = Math.min(9, length / 2)
  const angle = Math.atan2(dy, dx)
  const side = (turn: number) => `${x + dx - head * Math.cos(angle + turn)} ${y + dy - head * Math.sin(angle + turn)}`
  return (
    <g className={color}>
      <path d={`M${x} ${y}L${x + dx} ${y + dy}M${side(0.5)}L${x + dx} ${y + dy}L${side(-0.5)}`} />
      {label && (
        <Label x={x + dx + 13 * Math.cos(angle)} y={y + dy + 13 * Math.sin(angle) + 5}>
          {label}
        </Label>
      )}
    </g>
  )
}

/** סימון או מספר בכתב יד. הסימונים מוחלפים לפי ההגדרות של המשתמש. */
export const Label = ({ x, y, children }: { x: number; y: number; children: string }) => (
  <text x={x} y={y}>
    {written(children)}
  </text>
)

export const Floor = ({ y = FLOOR }: { y?: number }) => (
  <path d={`M6 ${y}h308M24 ${y}l-7 9M84 ${y}l-7 9M144 ${y}l-7 9M204 ${y}l-7 9M264 ${y}l-7 9`} />
)

/** גלגל שמסתובב בדיוק לפי הדרך שעבר, בלי להחליק */
export function Wheel({ x, y = FLOOR, r = 8, rolled }: { x: number; y?: number; r?: number; rolled: number }) {
  return (
    <g transform={`translate(${x} ${y - r}) rotate(${((rolled / r) * 180) / Math.PI})`}>
      <circle className="paper" r={r} />
      <path d={`M0 ${-r}V${r}M${-r} 0H${r}`} />
    </g>
  )
}

/** ניוטון. x, y הם מקום הרגליים, step הוא הדרך שהלך ו־arm הזווית של היד. */
export function Newton(props: { x: number; y?: number; size?: number; left?: boolean; step?: number; arm?: number; lean?: number; hair?: number }) {
  const { x, y = FLOOR, size = 1.5, left = false, step = 0, arm = 0, lean = 0, hair = 0 } = props
  const swing = 32 * Math.sin(step / 7)
  return (
    <g className="newton" transform={`translate(${x} ${y}) scale(${left ? -size : size} ${size}) rotate(${lean}) translate(-22 -38)`}>
      <path transform={`rotate(${swing} 22 27)`} d="M22 27v11h4" />
      <path transform={`rotate(${-swing} 22 27)`} d="M22 27v11h4" />
      <path className="coat" d="M20 16c-3 4-5 9-8 13l14-1c1-5 1-9-1-12z" />
      <path transform={`rotate(${arm} 24 19)`} d="M24 19h11" />
      <path className="wig" transform={`rotate(${hair} 22 8)`} d="M17 15c-4 0-5-4-3-6-2-4 2-8 5-6 2-3 8-3 9 1l-4 3-1 8z" />
      <path className="face" d="M22 6c4-2 8 0 8 4s-2 6-5 6-5-2-4-5z" />
      <path d="M27 9v1M30 10l2 1-2 1" />
    </g>
  )
}

export function Apple({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path className="apple" d="M0-8c-8-5-13 0-12 7 1 6 6 11 12 8 6 3 11-2 12-8 1-7-4-12-12-7z" />
      <path d="M0-8c0-4 2-6 5-7" />
    </g>
  )
}

/** x הוא החזית של המשאית, שנוסעת ימינה */
export const Truck = ({ x, rolled = x, children }: { x: number; rolled?: number; children?: ReactNode }) => (
  <g>
    <path className="paper" d={`M${x - 78} ${FLOOR - 50}h50v42h-50z`} />
    <path className="tint" d={`M${x - 28} ${FLOOR - 38}h16l12 14v16h-28z`} />
    <Wheel x={x - 62} rolled={rolled} />
    <Wheel x={x - 14} rolled={rolled} />
    {children}
  </g>
)

/** מה שרואים בסצנה: הנוסחה שנכתבת מתחתיה, והציור ברגע t */
export interface Scene {
  /** אחת הנוסחאות מההסבר של אותו תת נושא */
  formula: string
  draw: (t: number) => ReactNode
}
