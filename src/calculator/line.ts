import { formatNumber } from '../questions/engine'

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

/** מה שמוצג אחרי ה־=. מספר קטן נשאר עם ארבע ספרות משלו, ולא הופך ל־0 */
export const shownResult = (value: number) =>
  value !== 0 && Math.abs(value) < 0.01 ? typed(Number(value.toPrecision(4))).replace('-', '−') : formatNumber(round(value, 4), 4)

/** המספר שנכנס לתרגיל מכפתור של סעיף קודם: בדיוק מה שכתוב על הכפתור */
export const rounded = (value: number) => (value !== 0 && Math.abs(value) < 0.01 ? Number(value.toPrecision(4)) : round(value, 4))

/** מה שמועתק לשדה התשובה: שתי ספרות אחרי הנקודה, ובמספר קטן מאוד שלוש ספרות משלו, כמו תשובות האתר */
export const forAnswer = (value: number) => typed(Math.abs(value) < 0.1 ? Number(value.toPrecision(3)) : round(value, 2))
