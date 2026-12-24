import { showAnswer } from '../../questions/engine'
import type { Name } from './types'

/** מספר ויחידה, כמו בספר הקורס */
export const f = (n: number) => showAnswer(Math.abs(n) < 1e-6 ? 0 : n)
export const q = (n: number, unit: string) => (unit === '°' ? `${f(n)}°` : unit ? `${f(n)} ${unit}` : f(n))
export const by = (name: Name, male: string, female: string, plural: string) => ({ m: male, f: female, p: plural })[name.gender]
/** ״הרכב״ */
export const the = (name: Name) => `ה${name.text}`

export const LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת'
export const sectionName = (n: number) => `סעיף ${LETTERS[n] ?? n + 1}׳`

/** מי שאפשר לבחור מהרשימה */
export const BODIES: Name[] = (
  [
    ['רכב', 'm'],
    ['משאית', 'f'],
    ['אוטובוס', 'm'],
    ['רכבת', 'f'],
    ['אופנוע', 'm'],
    ['אופניים', 'p'],
    ['רץ', 'm'],
    ['ארגז', 'm'],
    ['תיבה', 'f'],
    ['עגלה', 'f'],
    ['מזחלת', 'f'],
    ['כדור', 'm'],
    ['אבן', 'f'],
    ['משקולת', 'f'],
  ] as const
).map(([text, gender]) => ({ text, gender }))

/** מספר בתוך חישוב: שלילי בסוגריים */
export const n = (value: number) => (value < 0 && f(value) !== '0' ? `(${f(value)})` : f(value))
/** שורת חישוב: הנוסחה, ההצבה והתוצאה */
export const line = (text: string, sign: string, formula: string, placed: string, value: number, unit: string) => ({
  text,
  math: `${sign} = ${formula}${placed && placed !== formula ? ` = ${placed}` : ''} = ${q(value, unit)}`,
})
