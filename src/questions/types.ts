import type { Ground } from '../engine/ground'
import type { Scene } from '../engine/scene'
import type { Rng } from './random'

export type Difficulty = 'easy' | 'medium' | 'hard' | 'challenge'
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard', 'challenge']
export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  easy: 'קלה',
  medium: 'בינונית',
  hard: 'קשה',
  challenge: 'מאתגרת',
}

export type Numbers = Record<string, number>

export interface Step {
  text: string
  /** שורת חישוב, מוצגת משמאל לימין */
  math?: string
  /** שלב שנוסף לפתרון המפורט, שמוצג בינתיים רק למנהלי האתר */
  extra?: boolean
  /** שורה קצרה שהפתרון המפורט מחליף בפירוט */
  basic?: boolean
}

/** טעות נפוצה: אם התלמיד עונה את הערך הזה, הוא מקבל הסבר ממוקד. */
export interface Mistake {
  value: number
  explain: string
}

/** מה שכותבים עבור כל שאלה. המספרים נבחרים ב־numbers, וכל השאר מחושב מהם. */
export interface Template<N extends Numbers = Numbers> {
  id: string
  difficulty: Difficulty
  numbers: (rng: Rng) => N
  text: (n: N) => string
  unit: string
  answer: (n: N) => number
  hint: (n: N) => string
  solution: (n: N) => Step[]
  mistakes?: (n: N) => Mistake[]
  scene?: (n: N) => Scene
  /** על מה עומדים בסעיף הזה. בלעדיו לפי content/ground.ts, ו־null הוא קרקע רגילה */
  ground?: Ground | null
  /** תשובות לבחירה במקום הקלדה. answer הוא הערך של הנכונה */
  choices?: (n: N) => Choice[]
  /** בודק תשובה בעצמו, במקום ההשוואה הרגילה. יש בשאלות שמחושבות במנוע הסעיפים */
  judge?: (n: N, value: number) => Verdict
}

/** מספר שאפשר לשנות בדף ההסבר */
export interface Input {
  name: string
  unit: string
  min: number
  max: number
  step: number
  start: number
}

/** משחק עם הנוסחה: מזיזים מספר ורואים איך התוצאה משתנה. */
export interface Explorer<K extends string = string> {
  inputs: Record<K, Input>
  result: { name: string; unit: string; value: (n: Record<K, number>) => number }
  math: (n: Record<K, number>) => string
}

/** ההסבר של תת נושא, בשפה פשוטה. */
export interface Lesson {
  /** הרעיון, עם דוגמה מהחיים */
  idea: string[]
  formulas: { math: string; text: string }[]
  symbols: { sign: string; meaning: string; unit: string }[]
  /** מה קורה כשמשנים משהו, ולמה */
  changes: { change: string; result: string }[]
  explore: Explorer
}

export interface Subtopic {
  id: string
  title: string
  lesson: Lesson
  templates: Template[]
}

export interface Topic {
  id: string
  title: string
  subtopics: Subtopic[]
}

export interface Choice {
  value: number
  label: string
}

/** explain: למה לא, כשאפשר לזהות */
export type Verdict = { correct: true } | { correct: false; explain: string | null }

/** שאלה מוכנה להצגה, אחרי שנבחרו המספרים. */
export interface Question {
  templateId: string
  seed: number
  difficulty: Difficulty
  numbers: Numbers
  text: string
  /** תרגיל או נתונים שמוצגים מתחת לטקסט, כל אחד בשורה. יש רק בשאלה שמורה הקליד */
  math?: string[]
  /** תמונה או שרטוט שהמורה צירף, מזהה ב־taskImages */
  image?: string
  /** שאלה אמריקאית: התשובות לבחירה, לפי סדר ההצגה. בלעדיהן מקלידים מספר */
  choices?: Choice[]
  unit: string
  answer: number
  /** ריק בשאלה שמורה הקליד, ואז אין כפתור רמז */
  hint: string
  solution: Step[]
  mistakes: Mistake[]
  scene?: Scene
  /** מזהה הסעיף, כשהשאלה היא סעיף של שאלה גדולה */
  part?: string
  /** מה הייתה התשובה לו g היה אחר מזה שנבחר. לזיהוי מי שחישב עם ערך אחר */
  otherG: { g: number; value: number }[]
  judge?: (value: number) => Verdict
}

/** עוזר לכתיבת משחק עם נוסחה, עם שמות מדויקים למספרים שלו. */
export function explorer<K extends string>(definition: Explorer<K>): Explorer {
  return definition as unknown as Explorer
}

/** עוזר לכתיבת תבנית עם טיפוסים מדויקים למספרים שלה. */
export function template<N extends Numbers>(definition: Template<N>): Template {
  return definition as unknown as Template
}
