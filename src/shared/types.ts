import type { Timestamp } from 'firebase/firestore'
import type { SkinChoice } from '../engine/vehicles'
import type { Difficulty } from '../questions/types'

/** null בתאריך פירושו שהשמירה עוד לא הגיעה לשרת */
export type Time = Timestamp | null

export type Role = { role: 'class'; classIds: string[] }

/** איך התפקיד שמור במסד. 'head' מגרסה ישנה, ולא נותן שום הרשאה. classId הוא מהגרסה שבה למנהל הייתה כיתה אחת, ולא נכתב יותר */
export type SavedRole = { role: 'head' } | { role: 'class'; classIds?: string[]; classId?: string }

/** מה תרגלו בשעה אחת: דקות, שאלות ושלבים שנגמרו, וכמה מהם הצליחו */
export interface HourActivity {
  minutes?: number
  answered?: number
  correct?: number
}
/** הפעילות ביום אחד, לפי שעות. המפתח הוא השעה, מ־0 עד 23 */
export type DayActivity = Record<string, HourActivity>

export interface SubtopicProgress {
  answered: number
  correct: number
  /** עשר התשובות האחרונות, למשל "1101". האחרונה מימין. */
  recent: string
  /** עשר שאלות ההבנה האחרונות על תת הנושא: 1 כשענו נכון בניסיון הראשון. לא נספר כתשובות ולא בנקודות */
  understood?: string
  /** ניצחונות מלאים, וניצחונות בעזרה (אחרי רמז או בניסיון השני), לפי קושי. חסר אצל מי שתרגל לפני שהיו נקודות */
  wins?: Partial<Record<Difficulty, number>>
  hintedWins?: Partial<Record<Difficulty, number>>
  /** מה שנצבר בתרגול בלבד, לפי קושי, בחצאים: תשובה מלאה 2, אחרי רמז או טעות 1. חסר אצל מי שלא ענה מאז שהתרגול נספר לבד */
  practice?: Partial<Record<Difficulty, number>>
  /** מה שנצבר בחזרה היומית, בחצאים. חסר אצל מי שעוד לא ענה בה נכון */
  daily?: number
  /** רצף הניצחונות הנוכחי, והארוך ביותר עד היום */
  streak?: number
  bestStreak?: number
  /** כמה תפוחים יש בכל שלב במפה, לפי מזהה התבנית שלו. בקוד הם נקראים stars, כי כך הם כבר שמורים אצל התלמידים */
  stages?: Record<string, number>
  /** בשלבים עם סעיפים: החלק מנקודות השלב, בין 0 ל־1, שהושג בניסיון הטוב ביותר, לפי מזהה התבנית */
  sections?: Record<string, number>
  /** כמה ניסיונות היו בכל שלב, לפי מזהה התבנית. לפיו נקבעים המספרים בניסיון הבא. ניסיון נספר מהסעיף הראשון שנגמר, כי אז רואים פתרון */
  tries?: Record<string, number>
  /** בתרגול ההשלמות (במפתח understanding): הזיכוי על כל שאלה, בחצאים, מהפעם הראשונה */
  extra?: Record<string, number>
  /** במפתח understanding: הספירה של ההישגים, ראו src/game/feats.ts */
  counts?: Record<string, number>
  /** במפתח memory: השיא במצאו את הזוג, בנקודות, לפי נושא ורמה (recordKey ב־src/games/pairs.ts). במפתח target: השיא בפגיעה במטרה, לפי רמה */
  records?: Record<string, number>
  /** מהגרסה הראשונה של המשחק: הכי מעט טעויות לפי רמה. לא נכתב יותר */
  memory?: Record<string, number>
  /** במפתח memory: נוסחאות שהתבלבלו בהן, לפי ה־slug, כדי שיחזרו בלוחות הבאים */
  mixups?: Record<string, number>
  /** מהגרסה הראשונה, כשהיה שלב אחד לתת נושא. לא נכתב יותר */
  stars?: number
}

export interface DailyQuestion {
  subtopicId: string
  templateId: string
  seed: number
}

/** החזרה היומית האחרונה שהתחילו */
export interface Daily {
  /** היום שלה, למשל 2026-12-23 */
  day: string
  questions: DailyQuestion[]
  /** התוצאות עד עכשיו, בחצאים: 2 נכון, 1 אחרי רמז או טעות, 0 לא נפתר */
  results: number[]
  /** כמה ימים ברצף גמרו את החזרה לפני היום הזה. חסר כשאין רצף */
  streak?: number
}

export interface Profile {
  name: string
  email: string
  photo: string | null
  classId: string | null
  joinCode: string | null
  progress: Record<string, SubtopicProgress>
  /** הסקין שנבחר לכל סוג כלי. חסר אצל מי שעוד לא בחר */
  skins?: SkinChoice & { /** המסגרת שנבחרה לתמונה, ראו content/frames.ts */ frame?: string; /** הצבע המיוחד של כל סקין, ראו content/paints.ts */ paints?: Record<string, number>; /** רמות שנוספו לסקין על גביעי פרקים */ boosts?: Record<string, number> }
  /** מתי ההודעות לכיתה נקראו לאחרונה. חסר אצל מי שעוד לא קיבל */
  newsSeen?: Time
  /** פרסים שהתקבלו: false הוא מתנה שעוד לא נפתחה. ראו src/game/awards.ts */
  awards?: Record<string, boolean>
  /** מתי כל צ'אט נקרא לאחרונה, לפי seenKey ב־src/chat/chat.ts, ומתי מורה ראה את הטעויות במטלות. חסר אצל מי שעוד לא פתח צ'אט */
  chatSeen?: Record<string, Time>
  lastPractice: { subtopicId: string; difficulty: string } | null
  /** חסר אצל מי שעוד לא עשה חזרה יומית */
  daily?: Daily
  createdAt: Time
  lastActive: Time
}

/** בקשה לפתוח כיתה, במסמך classRequests/<המשתמש>. נמחקת כשמאשרים או מבטלים */
export interface ClassRequest {
  /** מזהה המסמך. מתמלא בקריאה */
  uid?: string
  className: string
  name: string
  email: string
  photo: string | null
  status: 'waiting' | 'rejected'
  at: Time
}

/** בקשה להצטרף לכיתה, במסמך joinRequests/<המשתמש>. נמחקת כשמאשרים או מבטלים */
export interface JoinRequest {
  /** מזהה המסמך. מתמלא בקריאה */
  uid?: string
  classId: string
  className: string
  /** הקוד שבקישור שדרכו הגיעו */
  code: string
  name: string
  email: string
  photo: string | null
  status: 'waiting' | 'rejected'
  at: Time
}

/** personal היא שיחה שמנהל פתח, והשאר פניות של תלמידים */
export type InquiryType = 'mistake' | 'physics' | 'bug' | 'idea' | 'personal'
export type InquiryStatus = 'new' | 'working' | 'answered'

export interface AttachedQuestion {
  templateId: string
  seed: number
  numbers: Record<string, number>
  text: string
  expected: number
  given: number | null
}

export interface Inquiry {
  id: string
  /** התלמיד שהשיחה שלו, גם כשמנהל פתח אותה */
  uid: string
  name: string
  /** המנהל שפתח את השיחה. חסר בפנייה של תלמיד */
  from?: { uid: string; name: string }
  classId: string | null
  type: InquiryType
  text: string
  status: InquiryStatus
  ownerSeen: boolean
  question: AttachedQuestion | null
  device: string | null
  createdAt: Time
  updatedAt: Time
}

/** הודעה של מנהל לכל הכיתה */
export interface News {
  id: string
  classId: string
  uid: string
  name: string
  text: string
  at: Time
}

export interface Reply {
  id: string
  uid: string
  name: string
  fromAdmin: boolean
  text: string
  at: Time
}
