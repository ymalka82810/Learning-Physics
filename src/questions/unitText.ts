import { parseAnswer } from './engine'

const SYMBOLS: Record<string, string> = {
  'מטר': 'm',
  'מטרים': 'm',
  'מטר לשנייה': 'm/s',
  'מטר לשנייה בריבוע': 'm/s²',
  'ניוטון': 'N',
  'קילוגרם': 'kg',
  'ק״ג': 'kg',
  'ק״מ': 'km',
  'קמ״ש': 'km/h',
  'שניות': 's',
  'דקות': 'min',
  'שעות': 'h',
  'מעלות': '°',
  'הרץ': 'Hz',
  'רדיאן': 'rad',
  'רדיאן לשנייה': 'rad/s',
  'רדיאן לשנייה בריבוע': 'rad/s²',
}

/** היחידה שליד שדה התשובה: השם, ואחריו הסימון. יחידה לא מוכרת (או שכבר יש בה סימון) נשארת כמו שהיא */
export const unitText = (unit: string) => (SYMBOLS[unit] ? `${unit} (${SYMBOLS[unit]})` : unit)

const SPELLED = /^([^()]+) \(([^()]+)\)$/
/** רק הסימון, למקום צר: m/s */
export const unitSign = (unit: string) => SPELLED.exec(unit)?.[2] ?? SYMBOLS[unit] ?? unit
/** ‏m/s2,‏ m/s^2 ו־m/s² הם אותה יחידה */
const plainUnit = (text: string) => text.toLowerCase().replaceAll('²', '2').replace(/[\s^"'״׳\u200e\u200f]/g, '')
/** כל הדרכים לכתוב את היחידה: ״מטר לשנייה״, m/s */
function waysOf(unit: string) {
  const [, name, sign] = SPELLED.exec(unit) ?? []
  const symbol = sign ?? SYMBOLS[unit] ?? unit
  return [unit, name ?? unit, symbol, ...Object.keys(SYMBOLS).filter((key) => SYMBOLS[key] === symbol)].map(plainUnit)
}

/** התשובה שבשדה, גם כשכתבו לידה את היחידה של השדה. ביחידה אחרת המספר לא מתאים, ולכן הוא לא נקרא */
export function readAnswer(raw: string, unit: string): number | null {
  const value = parseAnswer(raw)
  if (value !== null || !unit) return value
  const [, number, rest] = /^\s*([−–־-]?[\d.,]+)\s*(\D.*)$/.exec(raw) ?? []
  return number && waysOf(unit).includes(plainUnit(rest!)) ? parseAnswer(number) : null
}
