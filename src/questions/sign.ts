/*
 * מספר נכון עם סימן אחר. כששואלים על גודל, או כשהשאלה לא קבעה איזה כיוון חיובי,
 * הסימן תלוי במי שפותר, ולכן זו לא טעות בפיזיקה.
 * בינתיים רק אצל מנהלי האתר (usePreview).
 */

let on = false
export const setSignRule = (value: boolean) => void (on = value)

/** רק גדלים שיש להם כיוון. בזמן או במסה מינוס הוא לא עניין של כיוון */
const UNITS = new Set(['m', 'm/s', 'm/s²', 'km', 'km/h', 'N', 'מטר', 'מטרים', 'מטר לשנייה', 'מטר לשנייה בריבוע', 'ניוטון', 'קמ״ש', 'ק״מ'])
/** בשאלות האלה הסימן הוא חלק מהתשובה */
const SIGNED_ASK = /מיקום|רכיב|זווית|שיעור/
/** השאלה קבעה כיוון: במילים, בגרף, בצירים או בנתון שלילי */
const DIRECTED = /הכיוון החיובי|חיובי כלפי|כלפי מעלה הוא חיובי|בכיוון השלילי|ציר ה?-?־?[xy]|גרף|−[\u2066-\u2069\s]*\d/

export interface Asked {
  /** השאלה עצמה */
  ask: string
  /** כל מה שהתלמיד רואה: הסיפור, הנתונים והשאלה */
  context: string
  unit: string
}

/** ההערה לתלמיד כשההבדל היחיד הוא הסימן ומותר לקבל אותו, אחרת null */
export function signNote({ ask, context, unit }: Asked, value: number, expected: number, tolerance = 0.01): string | null {
  if (!on || !UNITS.has(unit) || expected === 0 || value * expected >= 0) return null
  const near = Math.abs(-value - expected) <= Math.max(Math.abs(expected) * Math.max(tolerance, 0.01), 1e-9) || Number((-value).toFixed(2)) === Number(expected.toFixed(2))
  if (!near) return null
  const magnitude = /גודל/.test(ask) && expected > 0
  if (!magnitude && (SIGNED_ASK.test(ask) || DIRECTED.test(`${context}\n${ask}`))) return null
  return expected > 0 ? 'המספר נכון, כאן כותבים בלי מינוס.' : 'המספר נכון. לפי כיוון התנועה, כאן כותבים אותו עם מינוס.'
}
