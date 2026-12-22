import type { Numbers } from '../questions/types'

/** ניחוש לפני החישוב. טעות בו לא עולה כלום. */
export interface Guess {
  ask: string
  options: string[]
  /** המקום של התשובה הנכונה ב־options, מ־0 */
  right: number
  why: string
}

/** שלב אחד במפה. החישוב, הרמז והפתרון באים מתבנית התרגול, וכאן כותבים רק את העלילה. */
export interface Mission<N extends Numbers = Numbers> {
  subtopicId: string
  /** התבנית שממנה באים המספרים והפתרון. היא גם המזהה של השלב, ולכן לכל תבנית שלב אחד */
  templateId: string
  title: string
  event: string[]
  guess?: Guess
  /** השאלה בתוך הסיפור, עם כל הנתונים של התבנית. בלעדיה מוצגת השאלה של התבנית */
  text?: (n: N) => string
  /** מה קורה בשטח כשהתשובה קטנה מדי או גדולה מדי */
  miss?: { low: string; high: string }
  win: string
  fail: string
}

export interface Chapter {
  title: string
  /** מה קרה ולמה יוצאים, בשני משפטים. מוצג במפה מתחת לציור */
  happened: string
  /** הנוף של הפרק במפה */
  land: 'road' | 'storm' | 'snow' | 'village'
  missions: Mission[]
}

/** עוזר לכתיבת משימה עם שמות מדויקים למספרים שלה. */
export function mission<N extends Numbers>(definition: Mission<N>): Mission {
  return definition as unknown as Mission
}
