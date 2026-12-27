import { calculate, type Sum } from '../tasks/calc'
import { formatNumber } from '../questions/engine'

/** שורת התרגיל במחשבון, והמקום שבו כותבים בה */
export interface Line {
  text: string
  at: number
}

const FUNCTIONS = ['sin ', 'cos ', 'tan ']

export function insert({ text, at }: Line, key: string): Line {
  return { text: text.slice(0, at) + key + text.slice(at), at: at + key.length }
}

/** sin נמחק כמילה שלמה, ולא אות אחר אות */
export function erase({ text, at }: Line): Line {
  if (at === 0) return { text, at }
  const before = text.slice(0, at)
  const size = FUNCTIONS.some((f) => before.endsWith(f)) ? 4 : 1
  return { text: text.slice(0, at - size) + text.slice(at), at: at - size }
}

export const solve = (text: string): Sum | null => calculate(text)

/** עיגול של חצי כלפי מעלה, כמו בכיתה: 2.675 הוא 2.68, אף שבבינארי הוא קצת פחות */
function round(value: number, digits: number) {
  const [head, power = '0'] = String(Math.abs(value)).split('e')
  const whole = Math.round(Number(`${head}e${Number(power) + digits}`))
  return Math.sign(value) * Number(`${whole}e${-digits}`)
}

/** מה שנכנס לשורה כתוצאה. מספר זעיר בכתיב של המחשב (1e-7) לא נקרא בחזרה */
export function typed(value: number) {
  const text = String(value)
  return text.includes('e') ? value.toFixed(20).replace(/\.?0+$/, '') : text
}

/** תוצאה שנכנסת לתוך תרגיל. שלילית בסוגריים, כדי ש־x² אחריה יעלה בריבוע גם את המינוס */
export const asTerm = (value: number) => (value < 0 ? `(${typed(value)})` : typed(value))

/** מה שמוצג אחרי ה־=. מספר קטן נשאר עם ארבע ספרות משלו, ולא הופך ל־0 */
export const shownResult = (value: number) =>
  value !== 0 && Math.abs(value) < 0.01 ? typed(Number(value.toPrecision(4))).replace('-', '−') : formatNumber(round(value, 4), 4)

/** מה שמועתק לשדה התשובה: שתי ספרות אחרי הנקודה, ובמספר קטן מאוד שלוש ספרות משלו, כמו תשובות האתר */
export const forAnswer = (value: number) => typed(Math.abs(value) < 0.1 ? Number(value.toPrecision(3)) : round(value, 2))

/** מקש שפותח תרגיל חדש כשבשורה עומדת תוצאה אחרי = */
export const startsNew = (key: string) => /^([\d.(√π]|sin |cos |tan |קודמת)$/.test(key)
