/** צבע מיוחד לסקין: אחד על כל חמש דרגות, לפי הסדר. המזהה נשמר בחשבון, ולכן מוסיפים רק בסוף */
export interface Paint {
  id: number
  name: string
  /** הגוון, במעלות */
  hue: number
  /** כמה הצבע כהה או בהיר ביחס לציור. 1 בלי שינוי */
  light?: number
}

export const RANKS_PER_PAINT = 5

export const paints: Paint[] = [
  { id: 1, name: 'טורקיז', hue: 176 },
  { id: 2, name: 'כתום שקיעה', hue: 22 },
  { id: 3, name: 'סגול ענבים', hue: 275 },
  { id: 4, name: 'ליים', hue: 84 },
  { id: 5, name: 'תכלת קרח', hue: 200, light: 1.25 },
  { id: 6, name: 'פטל', hue: 335 },
  { id: 7, name: 'צהוב חשמלי', hue: 52, light: 1.15 },
  { id: 8, name: 'כחול לילה', hue: 228, light: 0.75 },
  { id: 9, name: 'אדום לבה', hue: 6 },
]

export const swatch = ({ hue, light = 1 }: Paint) => `hsl(${hue} 75% ${Math.round(45 * light)}%)`
