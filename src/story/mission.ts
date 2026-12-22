import type { Numbers } from '../questions/types'

/** ניחוש לפני החישוב. טעות בו לא עולה כלום. */
export interface Guess {
  ask: string
  options: string[]
  /** המקום של התשובה הנכונה ב־options, מ־0 */
  right: number
  why: string
}

/** משימה אחת בסיפור. החישוב, הרמז והפתרון באים מתבנית התרגול, וכאן כותבים רק את העלילה. */
export interface Mission<N extends Numbers = Numbers> {
  subtopicId: string
  /** התבנית שממנה באים המספרים והפתרון */
  templateId: string
  title: string
  event: string[]
  guess: Guess
  /** השאלה בתוך הסיפור, עם כל הנתונים של התבנית */
  text: (n: N) => string
  /** מה קורה בשטח כשהתשובה קטנה מדי או גדולה מדי */
  miss?: { low: string; high: string }
  win: string
  fail: string
}

export interface Chapter {
  title: string
  missions: Mission[]
  /** רמות מתוכננות שעוד אין להן שאלות */
  soon?: string[]
}

/** עוזר לכתיבת משימה עם שמות מדויקים למספרים שלה. */
export function mission<N extends Numbers>(definition: Mission<N>): Mission {
  return definition as unknown as Mission
}
