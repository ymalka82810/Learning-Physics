import type { Step as Line } from '../../questions/types'
import type { Point } from '../graph'

/*
 * שאלה בסעיפים: מצב התחלתי ואחריו שרשרת סעיפים, וכל סעיף ממשיך מהמקום שבו הקודם נגמר.
 * נשמרים רק הבחירות של המורה. כל מספר ומשפט אחר מחושבים מהן, כל פעם מחדש.
 */

/** זכר, נקבה או רבים. לפיו נכתבים הפעלים */
export type Gender = 'm' | 'f' | 'p'
export interface Name {
  text: string
  gender: Gender
}

/** הערכים שמתארים את הרגע: זמן, מיקום, מהירות, מסה, כוח ומה שיוצא מהם */
export type State = Record<string, number>

export interface Start {
  topic: string
  story: string
  names: Name[]
  values: Record<string, number>
  /** מזהה של תמונה ב־taskImages */
  image?: string
  /** בנושא הגרפים: גרף המהירות שנתון לתלמיד */
  points?: Point[]
  /** בנושא הגרפים: תצוגה וטווחי צירים. בלעדיו וקטורי, והטווחים לפי הנתונים */
  view?: { vector?: boolean; tMax?: number; min?: number; max?: number }
}

export interface Words {
  text: string
  options: string[]
  right: number
}

/** ״מה אם״: שאלה על אפשרות אחרת, בלי לשנות את הסיפור */
export interface WhatIf {
  /** set: אילו הנתון היה אחר. times: אילו היה גדול פי. find: איזה נתון ייתן תוצאה מבוקשת */
  how: 'set' | 'times' | 'find'
  key: string
  value: number
  ask: string
}

export interface Step {
  type: 'ask' | 'change' | 'whatif'
  change?: { id: string; values: Record<string, number> }
  end?: { id: string; value: number }
  asks: string[]
  /** לשאלה על כמה זמנים, בשניות מתחילת הקטע */
  times?: number[]
  whatif?: WhatIf
  words?: Words
  /** נתון נוסף שהמורה כתב, לפני השאלה */
  note?: string
  mode: 'type' | 'choice'
  /** בבחירה: גם ״אחר״, והתלמיד מקליד את מה שיצא לו */
  other?: boolean
  /** תשובות שגויות שהמורה כתב במקום אלה שהאתר הציע */
  wrong?: Record<string, number[]>
  /** ״ידוע כי״: הערכים הנכונים עד כאן */
  recap?: boolean
  /** הדגמה חיה מעל השאלה */
  live?: boolean
}

/** סעיף ברשימת השאלות. start רק בראשון */
export interface ChainItem {
  kind: 'chain'
  /** קובע את סדר התשובות כשמערבבים */
  seed: number
  part?: boolean
  start?: Start
  step: Step
  /** במבחן: ה־g שהמורה קבע. בלעדיו מחשבים לפי ההגדרה של מי שפותר */
  g?: number
  /** מתי המורה תיקן את הסעיף אחרי שנשלח, במילישניות */
  fixed?: number
}

export interface Answer {
  key: string
  label: string
  /** השאלה כמו שהתלמיד קורא אותה */
  ask: string
  unit: string
  value: number
  /** הפתרון, שלב אחר שלב. מוצג לתלמיד רק כשמותר לראות תשובות */
  how: Line[]
  /** סימון כמה מתוך רשימה. value הוא סכום של 2 בחזקת המקום של כל מה שנכון */
  marks?: string[]
  /** בחירה מתוך תשובות במילים. value הוא המקום ברשימה */
  words?: string[]
  /** נקודה בגרף המהירות שהתלמיד בונה: הזמן שלה */
  graphAt?: number
}

export interface Solved {
  before: State
  after: State
  dt: number
  answers: Answer[]
  problem: string | null
  /** המצב לפני השינוי של הסעיף, כדי לקרוא בשם לכוח שמפסיק לפעול */
  prior?: State
  /** מה לא הגיוני בסעיף שהמורה שמר בכל זאת, עם שאלה ותשובות שכתב בעצמו. מוצג רק למורה */
  warn?: string
  /** חסר נתון, ולכן אי אפשר לשמור גם עם תשובות של המורה */
  missing?: true
  /** הגוף נשאר במנוחה ולא מגיע לסוף הקטע שנבחר, ולכן שואלים על הרגע עצמו ו־dt הוא 0 */
  stays?: true
  /** שאלה על רגע שכבר עבר: המצב ברגע ההוא. הסיפור עצמו לא זז, ולכן dt הוא 0 */
  past?: { at: number; before: State; after: State; dt: number }
}

export interface Field {
  key: string
  name: string
  unit: string
  start: number
  /** גדול מאפס */
  positive?: boolean
  /** לא שלילי */
  min0?: boolean
  gender: Gender
  /** השם שלו במצב, כשהוא שונה: x0 הוא x */
  state?: string
  /** בחירה מרשימה במקום מספר */
  pick?: string[]
  note?: string
}

/** מה שצריך כדי לחשב תשובה ולנסח אותה */
export interface Moment {
  names: Name[]
  before: State
  after: State
  dt: number
  g: number
  start: Start
}

export interface AskDef {
  id: string
  group: string
  name: string
  gender: Gender
  label: (m: Moment) => string
  ask: (m: Moment) => string
  unit: string | ((m: Moment) => string)
  /** מספר, או הסבר למה אי אפשר לשאול */
  value: (m: Moment) => number | string
  /** הפתרון: הנוסחה וההצבה */
  how: (m: Moment) => Line[]
  /** הפתרון שלם גם בלי מציאת התאוצה */
  bare?: boolean
  /** סימון כמה מתוך רשימה */
  marks?: (m: Moment) => string[]
  /** בחירה מתוך תשובות במילים. value הוא המקום ברשימה */
  words?: string[]
  /** צריך קטע תנועה, ולכן לא נשאל על רגע אחד */
  timed?: boolean
  /** מעדכן את המצב לפי מה שהתלמיד קיבל, כדי להמשיך מהמספרים שלו */
  sets?: (after: State, value: number, before: State) => void
}

export interface ChangeDef {
  id: string
  name: (names: Name[]) => string
  fields: Field[]
  text: (names: Name[], values: Record<string, number>, was?: State) => string
  /** הרגע שבו זה קרה, כהמשך של ״מרגע״: ״שהחל להאט״ */
  when?: (names: Name[], values: Record<string, number>, was?: State) => string
  apply: (s: State, values: Record<string, number>, g: number) => void
  /** איך מוצאים מזה את התאוצה, כשהיא לא נתונה */
  how?: (s: State, values: Record<string, number>) => Line[]
  /** מתי אפשר, או הסבר למה לא */
  allowed?: (s: State, values: Record<string, number>) => string | null
}

export interface EndDef {
  id: string
  name: string
  group: string
  /** בלי יחידה אין מה להקליד: ״עד לעצירה״ */
  unit?: string
  start?: number
  /** משך הקטע, או הסבר למה זה לא יכול לקרות */
  dt: (s: State, value: number, g: number) => number | string
  text: (names: Name[], value: number) => string
  /** הרגע שבו הקטע נגמר, כהמשך של ״ברגע״: ״העצירה״. אין כשהוא נקבע לפי זמן */
  when?: (names: Name[], value: number) => string
  /** איך מוצאים כמה זמן נמשך הקטע, כשזה לא נתון */
  how?: (s: State, value: number, dt: number) => Line[]
}

/** משהו שקורה מעצמו באמצע קטע: עצירה, פגיעה בקרקע */
export interface Event {
  dt: number
  /** הקטע לא יכול להימשך אחרי זה, וזה ההסבר */
  say: string
}

export interface Topic {
  id: string
  group: string
  name: string
  about: string
  story: string
  bodies: { label: string; start: Name }[]
  fields: Field[]
  /** בעיה בנתוני ההתחלה */
  check?: (values: Record<string, number>, start: Start) => string | null
  begin: (start: Start) => State
  /** מחשב את מה שיוצא מהנתונים: נורמל, חיכוך, תאוצה. use מחליף ערך במה שהתלמיד קיבל */
  derive: (s: State, g: number, use: (key: string, value: number) => number) => void
  /** מצב שלא ייתכן, אחרי derive */
  sane?: (s: State) => string | null
  /** [מיקום, מהירות, תאוצה]. בלי ends אין תנועה, והסעיפים שואלים על המצב עצמו */
  axes: [string, string, string][]
  /** תנועה שלא נקבעת רק מהצירים */
  move?: (s: State, dt: number, start: Start) => void
  event?: (s: State, names: Name[], g: number) => Event | null
  changes: ChangeDef[]
  ends: EndDef[]
  asks: AskDef[]
  givens: (start: Start) => string[]
  /** איך מוצאים את התאוצה, כשהיא יוצאת מהכוחות */
  how?: (s: State, g: number) => Line[]
  /** האם g יכול להשפיע. בשאלה עצמה הוא נכתב רק כשהתשובות תלויות בו */
  gravity: boolean
  /** ״הרכב ממשיך לנוע״. still: הכול במנוחה */
  goes: (names: Name[], first: boolean, s: State) => string
  /** מה כתוב ב״ידוע כי״ */
  recap?: (names: Name[], s: State) => string
}
