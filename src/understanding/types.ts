import type { Scene } from '../engine/scene'
import type { Force } from '../engine/scenes'

export type Direction = Force['to']

/** שאלת ״מה יקרה ולמה״. התשובות מוצגות בסדר מעורבב, ולכן כאן הנכונה תמיד ראשונה */
export interface Choice {
  kind: 'choice'
  id: string
  /** תת הנושא. לפיו ציר הלימוד של הכיתה פותח או סוגר את השאלה */
  subtopicId: string
  ask: string
  /** תשובה בלי אותיות בעברית מוצגת כנוסחה */
  right: string
  /** כל תשובה שגויה, ולצידה למה היא לא נכונה. ההסבר לא מגלה את הנכונה */
  wrong: [answer: string, explain: string][]
  why: string
  /** שורת נוסחה שמוצגת מתחת להסבר */
  math?: string
  /** ציור. graph מוצג כבר לפני שעונים, כי קוראים ממנו. אחר מוצג אחרי התשובה, ומראה מה קורה */
  scene?: () => Scene
}

export type ForceId = 'weight' | 'normal' | 'friction' | 'tension' | 'push' | 'air' | 'motion'

/** בניית תרשים כוחות: לכל כוח ברשימה מחליטים אם הוא פועל, ולאן */
export interface Diagram {
  kind: 'diagram'
  id: string
  subtopicId: string
  ask: string
  /** מדרון שיורד ימינה, במעלות. אז right הוא במורד, left במעלה, up בניצב החוצה ו־down אנכית למטה */
  angle?: number
  /** הכוחות שאפשר לבחור מהם, כולל מלכודות */
  offered: ForceId[]
  /** הכוחות שבאמת פועלים, ולאן */
  forces: Partial<Record<ForceId, Direction>>
  why: string
}

/** ״למצוא את הטעות״: פתרון של תלמיד אחר, ושורה אחת בו שגויה. לוחצים על השורה השגויה הראשונה */
export interface Mistake {
  kind: 'mistake'
  id: string
  subtopicId: string
  ask: string
  lines: string[]
  /** המקום ב־lines של השורה השגויה הראשונה */
  wrongAt: number
  why: string
  /** איך השורה הייתה צריכה להיות */
  fix: string
}

/** ״להרכיב את הפתרון״: שורות מעורבבות, ובוחרים אותן לפי הסדר. כאן הן כתובות בסדר הנכון */
export interface Order {
  kind: 'order'
  id: string
  subtopicId: string
  ask: string
  lines: string[]
  why: string
}

/** ״לצייר גרף״: בכל רגע בוחרים את הערך, ומהנקודות נבנה הקו */
export interface Graph {
  kind: 'graph'
  id: string
  subtopicId: string
  ask: string
  /** שם הציר האנכי, למשל x [m] */
  value: string
  times: number[]
  /** הערכים שאפשר לבחור */
  levels: number[]
  /** הערך הנכון בכל רגע */
  answer: number[]
  why: string
}

/** ״לנחש ואז לראות״: מזיזים דגל על הציור למקום שנראה נכון, ואחר כך מריצים */
export interface Guess {
  kind: 'guess'
  id: string
  subtopicId: string
  ask: string
  /** קצה הסרגל שבו בוחרים, במטרים */
  max: number
  answer: number
  why: string
  math?: string
  scene: () => Scene
}

/** חישוב אחד מתוך אירוע גדול: מקלידים מספר */
export interface Calc {
  kind: 'number'
  id: string
  subtopicId: string
  ask: string
  unit: string
  answer: number
  why: string
  math: string
}

export type Item = Choice | Diagram | Mistake | Order | Graph | Guess | Calc

/** נושא בתרגול ההשלמות: קושי אחד שתלמידים נתקלים בו */
export interface Skill {
  id: string
  title: string
  about: string
  items: Item[]
}

/** שלב בונוס במפה. לא חוסם שום דבר */
export interface Bonus {
  id: string
  title: string
  intro: string
  /** השלב בסיפור שלידו הוא נמצא. הוא נפתח אחרי שיש שם תפוח */
  after: string
  items: Item[]
}
