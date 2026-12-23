/*
 * לא בכל מקום לימוד מסמנים אותו דבר. בתוכן כותבים תמיד את הסימון הנפוץ,
 * וכאן הוא מוחלף בזמן ההצגה בסימון שהמשתמש בחר. החישובים לא משתנים.
 */

/** לכל גודל: האפשרויות, והראשונה היא הנפוצה ומה שכותבים בתוכן */
export const NOTATION = {
  displacement: { name: 'העתק', options: ['Δx', 's', 'd'], sample: 'Δx = v · t' },
  net: { name: 'שקול הכוחות', options: ['ΣF', 'R'], sample: 'ΣF = m · a' },
  weight: { name: 'משקל', options: ['W', 'G', 'Fg'], sample: 'W = m · g' },
  friction: { name: 'חיכוך', options: ['f', 'fₖ'], sample: 'f = μ · N' },
} as const

export type Quantity = keyof typeof NOTATION
export const QUANTITIES = Object.keys(NOTATION) as Quantity[]
export type Notation = Record<Quantity, string>

/** מחליף את הסימונים בנוסחה או ברשימת הסימונים. */
export function inNotation(math: string, chosen: Notation) {
  let result = math
  // בנושא ״דרך והעתק״ הדרך היא s. מי שבחר s להעתק מקבל d לדרך, כדי שלא יהיו שני s
  if (chosen.displacement === 's') result = result.replace(/^s(?= =|$)/, 'd')
  return result
    .replaceAll('Δx', chosen.displacement)
    .replaceAll('ΣF', chosen.net)
    .replace(/(?<![A-Za-z])W(?![A-Za-z])/g, chosen.weight)
    .replace(/(?<![A-Za-z])f(?![A-Za-zₖₛ])/g, chosen.friction)
}
