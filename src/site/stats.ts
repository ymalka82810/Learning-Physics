import type { ClassInfo } from '../admin/data'
import type { JoinRequest, Profile, Role } from '../shared/types'

export interface Member extends Pick<Profile, 'name' | 'classId' | 'progress' | 'lastActive' | 'createdAt'> {
  uid: string
}

export interface Group {
  students: number
  /** כמה מהם נכנסו לאתר בשבעת הימים האחרונים */
  active: number
  /** שאלות ושלבים שנגמרו מאז ההצטרפות, וכמה מהם הצליחו */
  answered: number
  correct: number
}
export interface ClassStats extends Group {
  info: ClassInfo
  teachers: string[]
  /** בקשות הצטרפות שמחכות לאישור */
  waiting: number
}
export interface SiteStats {
  classes: ClassStats[]
  /** כל התלמידים שבכיתות */
  all: Group
  teachers: number
  /** נכנסו לאתר, ואינם בכיתה ואינם מורים */
  outside: number
  /** חשבונות שנפתחו בשבעת הימים האחרונים */
  joined: number
}

const WEEK_MS = 7 * 86_400_000

/** תמונה של כל האתר. מנהל האתר לא נספר, ומורה לא נספר כתלמיד של הכיתה שהוא מלמד. */
export function siteStats(classes: ClassInfo[], members: Member[], roles: Map<string, Role>, requests: Pick<JoinRequest, 'classId' | 'status'>[], now: number): SiteStats {
  const people = members.filter((m) => roles.get(m.uid)?.role !== 'head')
  const taught = (uid: string) => {
    const role = roles.get(uid)
    return role?.role === 'class' ? role.classIds.filter((id) => classes.some((c) => c.id === id)) : []
  }
  // null הוא שמירה שעוד בדרך, כלומר עכשיו
  const thisWeek = (at: Profile['lastActive']) => now - (at?.toMillis() ?? now) < WEEK_MS
  const group = (students: Member[]): Group => {
    const progress = students.flatMap((s) => Object.values(s.progress))
    return {
      students: students.length,
      active: students.filter((s) => thisWeek(s.lastActive)).length,
      answered: progress.reduce((sum, p) => sum + p.answered, 0),
      correct: progress.reduce((sum, p) => sum + p.correct, 0),
    }
  }
  const studentsOf = (classId: string) => people.filter((m) => m.classId === classId && !taught(m.uid).includes(classId))
  return {
    classes: classes.map((info) => ({
      info,
      ...group(studentsOf(info.id)),
      teachers: people.filter((m) => taught(m.uid).includes(info.id)).map((m) => m.name),
      waiting: requests.filter((r) => r.classId === info.id && r.status === 'waiting').length,
    })),
    all: group(classes.flatMap((c) => studentsOf(c.id))),
    teachers: people.filter((m) => taught(m.uid).length > 0).length,
    outside: people.filter((m) => m.classId === null && taught(m.uid).length === 0).length,
    joined: people.filter((m) => thisWeek(m.createdAt)).length,
  }
}
