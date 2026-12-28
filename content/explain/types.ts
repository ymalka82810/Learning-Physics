import type { Scene } from '../../src/engine/scene'

/*
 * הסבר מורחב לנוסחה או למושג בדף הנוסחאות: מה זה, איך מגיעים לזה, והדגמה שמשחקים בה.
 * כאן כותבים את הסימון הנפוץ. הדף מחליף אותו בסימון של הכיתה.
 */

export type Numbers = Record<string, number>

export interface Input {
  name: string
  unit: string
  min: number
  max: number
  step: number
  start: number
}

export interface Demo {
  inputs: Record<string, Input>
  /** התוצאה למספרים שנבחרו. נבדקת בבדיקות מול תשובות ידועות */
  value: (n: Numbers) => number
  /** שורת החישוב עם המספרים, ובסופה התוצאה */
  line: (n: Numbers, result: string) => string
  /** במה לשים לב בציור */
  watch: string
  scene: (n: Numbers) => Scene
}

export interface Step {
  text: string
  math?: string
}

export interface Explanation {
  /** הכתובת: #/practice/formulas/<slug> */
  slug: string
  /** הנוסחה כמו שהיא כתובה בתת הנושא. חסר במושג */
  formula?: string
  title: string
  /** מה זה אומר, במילים */
  what: string[]
  /** איך מגיעים לזה, צעד אחרי צעד */
  how: Step[]
  demo: Demo
  /** איפה פוגשים את זה בחיים, או מה אפשר לנסות בבית */
  life: string
  /** מושגים שקשורים לזה (slug) */
  see?: string[]
}

export const input = (name: string, unit: string, min: number, max: number, start: number, step = 1): Input => ({ name, unit, min, max, step, start })
