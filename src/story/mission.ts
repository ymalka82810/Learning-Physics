import type { Scene } from '../engine/scene'
import type { Numbers, Step, Template } from '../questions/types'
import type { Start, Step as ChainStep } from '../tasks/chain/types'

/** ניחוש לפני החישוב. טעות בו לא עולה כלום. */
export interface Guess {
  ask: string
  options: string[]
  /** המקום של התשובה הנכונה ב־options, מ־0 */
  right: number
  why: string
}

/** סעיף אחד בשלב. נכתב כמו תבנית, אבל כולם חולקים את המספרים של התבנית של השלב */
export type Part<N extends Numbers = Numbers> = Pick<Template<N>, 'unit' | 'answer' | 'hint' | 'solution' | 'mistakes' | 'choices' | 'judge'> & {
  /** שם הסעיף בתוך השלב, בדרך כלל הסימן של מה שמוצאים בו */
  id: string
  /** הסעיפים הקודמים שהתוצאה שלהם עוזרת כאן. רק הם מוצגים לתלמיד */
  uses?: string[]
  ask: (n: N) => string
  /** ציור לסעיף הזה בלבד, כשנכנס בו גוף שלא מופיע בציור של השלב */
  scene?: Template<N>['scene']
  /** מה גילינו בסעיף, במשפט ובשורת חישוב. מוצג בסעיפים שצריכים אותו */
  found: (n: N) => Step
  /** כמה הסעיף קשה, מ־1 (הצבה אחת) עד 4. לא מוצג: לפיו מתחלקות נקודות השלב בין הסעיפים */
  weight: number
  /** בשאלה מתגלגלת כמה תשובות יכולות להיות באותו סעיף: המקום של הסעיף, מ־0. בלעדיו כל Part הוא סעיף */
  section?: number
}

/** שאלה שהמצב בה ממשיך מסעיף לסעיף ומחושב במנוע של src/tasks/chain, עם כמה תשובות בסעיף */
export interface Chained {
  start: Start
  steps: ChainStep[]
  /** רמז לכל סעיף */
  hints: string[]
}

/** שלב אחד במפה. החישוב, הרמז והפתרון באים מתבנית התרגול, וכאן כותבים רק את העלילה. */
export interface Mission<N extends Numbers = Numbers> {
  subtopicId: string
  /** התבנית שממנה באים המספרים והפתרון. היא גם המזהה של השלב, ולכן לכל תבנית שלב אחד */
  templateId: string
  title: string
  event: string[]
  guess?: Guess
  /** null: בלי מזג האוויר של הסיפור, כשמציגים את השלב כאירוע רגיל. בלי הערך לוקחים מ־content/sky.ts */
  sky?: null
  /** השאלה בתוך הסיפור, עם כל הנתונים של התבנית. בלעדיה מוצגת השאלה של התבנית */
  text?: (n: N) => string
  /**
   * שלב עם כמה סעיפים, כמו שאלת בגרות: פתיח עם הנתונים, ואחריו סעיפים שכל אחד ממשיך את הקודמים. כמה שהאירוע צריך, ולא יותר.
   * הציור מוצג בכל סעיף, ונעצר ב־revealUntil. whole: אחרי כמה סעיפים גמורים מותר לראות את כולו בלי לגלות תשובה.
   * 0 פירושו מההתחלה, ובלעדיו רק אחרי הסעיף האחרון
   */
  sections?: { intro: (n: N) => string; parts: Part<N>[]; whole?: number; scene?: (n: N) => Scene }
  /** שאלה מתגלגלת. sections.parts הן אותן תשובות אחת אחת, לשמירה, לטעויות ולקישורי עזרה */
  chain?: (n: N) => Chained
  /** מה קורה בשטח כשהתשובה קטנה מדי או גדולה מדי */
  miss?: { low: string; high: string }
  win: string
  fail: string
  /** שלב בונוס: לא חוסם את ההמשך, ולא נדרש לפרק הבא או לגביע */
  bonus?: boolean
  /** מספרים קבועים במקום אלה של הזרע, כשפותחים שאלה מקישור עזרה */
  fixed?: Numbers
}

export interface Chapter {
  title: string
  /** מה קרה ולמה יוצאים, בשני משפטים. מוצג במפה מתחת לציור */
  happened: string
  /** הנוף של הפרק במפה */
  land: 'road' | 'storm' | 'snow' | 'village' | 'fair'
  missions: Mission[]
}

/** עוזר לכתיבת משימה עם שמות מדויקים למספרים שלה. */
export function mission<N extends Numbers>(definition: Mission<N>): Mission {
  return definition as unknown as Mission
}
