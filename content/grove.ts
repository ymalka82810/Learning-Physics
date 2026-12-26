/*
 * המטע הכיתתי: כל הכיתה אוספת תפוחים יחד (תפוחי הסיפור), ובכל יעד
 * המטע גדל וכל מי שתרם מקבל פרס.
 * היעד נקבע בממוצע לתלמיד, ולכן מתאים לכל גודל כיתה.
 */
export interface Goal {
  /** מספר היעד, מ־1. נשמר בחשבון (class:N) ומתאים לתמונה public/grove/N.webp */
  n: number
  /** כמה תפוחים בממוצע לתלמיד */
  average: number
  /** מה נוסף למטע */
  grows: string
  /** מה מקבלים */
  reward: string
}

export const GOALS: readonly Goal[] = [
  { n: 1, average: 10, grows: 'שתיל', reward: 'מסגרת ״נבט״ לתמונה' },
  { n: 2, average: 30, grows: 'גדר ושביל', reward: 'רקע תפוחים לצ׳אט הכיתה' },
  { n: 3, average: 75, grows: 'עץ פורח', reward: 'המסגרת משתדרגת ל״עץ פורח״' },
  { n: 4, average: 150, grows: 'ספסל, ועליו ניוטון', reward: 'קלף נדיר' },
  { n: 5, average: 250, grows: 'עגלה', reward: 'הסקין ״עגלת התפוחים״' },
  { n: 6, average: 350, grows: 'כן עם גביע', reward: 'גביע הכיתה' },
  { n: 7, average: 600, grows: 'טחנת רוח', reward: 'כרטיס שדרוג לסקין' },
  { n: 8, average: 1000, grows: 'מטע שלם', reward: 'מסגרת זהב ״מטע״' },
  { n: 9, average: 1700, grows: 'מעבדה קטנה', reward: 'סט קלפים של מדען אורח' },
  { n: 10, average: 2500, grows: 'ספינת אוויר', reward: 'הסקין ״ספינת האוויר״' },
  { n: 11, average: 3300, grows: 'מצפה כוכבים', reward: 'עלים זוהרים לכדור הבדולח בדירוג' },
  { n: 12, average: 4000, grows: 'זיקוקים מעל המטע', reward: 'מסגרת מונפשת והתואר ״מייסדי המטע״' },
]

/** היעדים שהפרס שלהם כבר בנוי. את השאר בונים לפני שהכיתה מתקרבת אליהם */
export const BUILT = 6

export const goalKey = (n: number) => `class:${n}`
/** כמה תפוחים צריך לתרום כדי לקבל את הפרס: עשירית מהממוצע של היעד */
export const shareOf = (goal: Goal) => Math.ceil(goal.average / 10)
export const targetOf = (goal: Goal, members: number) => goal.average * members

/** כמה יעדים הכיתה עברה, לפי הסדר */
export const reachedCount = (total: number, members: number) => (members > 0 ? GOALS.filter((goal) => total >= targetOf(goal, members)).length : 0)

/** כמה צמחים קטנים מופיעים בין יעד ליעד (art/render_grove.py) */
export const PER_GOAL = 8

/** כמה צמחים קטנים יש במטע, כשהוא מצויר עד היעד done: כך מרגישים התקדמות גם בין יעד ליעד */
export function smallPlants(total: number, members: number, done: number) {
  const next = GOALS[done]
  if (!next) return GOALS.length * PER_GOAL
  const from = done ? targetOf(GOALS[done - 1]!, members) : 0
  const part = members > 0 ? (total - from) / (targetOf(next, members) - from) : 0
  return done * PER_GOAL + Math.max(0, Math.min(PER_GOAL - 1, Math.floor(part * PER_GOAL)))
}

/** הפרסים שמגיעים לתלמיד שתרם mine תפוחים ועוד לא שמורים אצלו */
export const newPrizes = (total: number, members: number, mine: number, saved: Record<string, boolean>) =>
  GOALS.filter((goal) => goal.n <= BUILT && goal.n <= reachedCount(total, members) && mine >= shareOf(goal) && !(goalKey(goal.n) in saved)).map((goal) => goal.n)
