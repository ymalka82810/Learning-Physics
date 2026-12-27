import type { Profile, Role } from '../shared/types'

export type Member = Pick<Profile, 'progress' | 'lastActive'>

export interface Group {
  students: number
  /** כמה מהם נכנסו לאתר בשבעת הימים האחרונים */
  active: number
  /** שאלות ושלבים שנגמרו, וכמה מהם הצליחו. 0 בכיתה קטנה מדי */
  answered: number
  correct: number
}

export interface ClassInfoForSite {
  id: string
  name: string
  /** שם המורה, כפי שנשמר כשהכיתה אושרה. חסר בכיתות ישנות */
  teacher?: string
  createdAt: number
}

export interface ClassStats {
  info: ClassInfoForSite
  /** null עד שמורה הכיתה נכנס לאתר */
  summary: Group | null
  hasTeacher: boolean
}

export interface SiteStats {
  classes: ClassStats[]
  all: Group
  teachers: number
}

/** בכיתה קטנה יותר אחוזי ההצלחה היו מגלים על תלמיד מסוים. אותו מספר ב־firestore.rules */
export const SMALLEST_GROUP = 3

const WEEK_MS = 7 * 86_400_000

/** המספרים של כיתה אחת, מתוך התלמידים שלה. בלי שמות */
export function summarise(students: Member[], now: number): Group {
  const progress = students.length < SMALLEST_GROUP ? [] : students.flatMap((s) => Object.values(s.progress))
  return {
    students: students.length,
    // null הוא שמירה שעוד בדרך, כלומר עכשיו
    active: students.filter((s) => now - (s.lastActive?.toMillis() ?? now) < WEEK_MS).length,
    answered: progress.reduce((sum, p) => sum + p.answered, 0),
    correct: progress.reduce((sum, p) => sum + p.correct, 0),
  }
}

/** תמונה של כל האתר, מהמספרים של הכיתות. roles: מי מלמד מה */
export function siteStats(classes: ClassInfoForSite[], summaries: Map<string, Group>, roles: Map<string, Role>): SiteStats {
  const taught = new Set([...roles.values()].flatMap((r) => r.classIds))
  const list = classes.map((info) => ({ info, summary: summaries.get(info.id) ?? null, hasTeacher: taught.has(info.id) }))
  const sum = (key: keyof Group) => list.reduce((total, c) => total + (c.summary?.[key] ?? 0), 0)
  return {
    classes: list,
    all: { students: sum('students'), active: sum('active'), answered: sum('answered'), correct: sum('correct') },
    teachers: [...roles.values()].filter((r) => r.classIds.some((id) => classes.some((c) => c.id === id))).length,
  }
}
