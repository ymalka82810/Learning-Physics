import { formatNumber } from '../src/questions/engine'

/** כמות עם היחידה שלה, מבודדת, כדי שלא תתפצל ולא תתהפך בתוך משפט בעברית */
export const qty = (value: number, unit: string) => `\u2066${formatNumber(value)} ${unit}\u2069`

/** שתי זוויות שהסינוס והקוסינוס שלהן עגולים */
export const ANGLES = [
  { angle: 37, sin: 0.6, cos: 0.8 },
  { angle: 53, sin: 0.8, cos: 0.6 },
]

export type Angle = { angle: number; sin: number; cos: number }

/** מה ידוע על הזווית, בסוף המשפט של השאלה */
export const trig = (n: Angle) => `(\u2066sin${n.angle}° = ${n.sin}\u2069, \u2066cos${n.angle}° = ${n.cos}\u2069)`
