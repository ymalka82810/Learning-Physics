import { collection, doc, documentId, getDoc, getDocs, limit, orderBy, query, where, writeBatch, type Timestamp } from 'firebase/firestore'
import type { Difficulty } from '../questions/types'
import { auth, db } from '../shared/firebase'
import { readRole } from '../account/session'
import type { DayActivity, Profile, Role, SavedRole, Time } from '../shared/types'

export interface Student extends Profile {
  uid: string
}
export interface ClassInfo {
  id: string
  name: string
  codes: string[]
}
/** תשובה שמורה. בשלב או בשאלה עם סעיפים נשמרת שורה אחת, כשהשאלה נגמרת */
export interface SavedAnswer {
  id: string
  subtopicId: string
  difficulty: Difficulty
  correct: boolean
  hintUsed: boolean
  at: Time
  templateId: string
  seed: number
  value: number | null
  expected: number
  /** בשאלה עם סעיפים. חסר בתשובות ישנות */
  parts?: { value: number | null; expected: number; correct: boolean; hint: boolean }[]
}
export interface Person {
  uid: string
  name: string
}

/** כל מי ששייך לכיתות שמלמדים */
export async function loadStudents(role: Role): Promise<Student[]> {
  const found = await getDocs(query(collection(db, 'users'), where('classId', 'in', role.classIds)))
  return toStudents(found.docs)
}

const toStudents = (docs: { id: string; data: () => unknown }[]): Student[] =>
  docs.map((d) => ({ uid: d.id, ...(d.data() as Profile) })).sort((a, b) => a.name.localeCompare(b.name, 'he'))

/** כל מי ששייך לכיתה, כולל מורה שלה שנכנס בקישור ההזמנה */
export const loadClassMembers = async (classId: string) =>
  toStudents((await getDocs(query(collection(db, 'users'), where('classId', '==', classId)))).docs)

/** תלמידי הכיתה, בלי המורים שלה: הם לא נספרים, כמו שהם לא מופיעים בדירוג */
export async function loadClassStudents(classId: string) {
  const [members, teachers] = await Promise.all([loadClassMembers(classId), teachersOf(classId)])
  return members.filter((s) => !teachers.has(s.uid))
}

/** רק מנהל האתר רואה את כל התפקידים. מורה של כיתה יודע רק על עצמו. */
async function teachersOf(classId: string): Promise<Set<string>> {
  const teaches = (saved: unknown) => {
    const role = readRole(saved as SavedRole | undefined)
    return role?.role === 'class' && role.classIds.includes(classId)
  }
  try {
    const roles = await getDocs(collection(db, 'roles'))
    return new Set(roles.docs.filter((d) => teaches(d.data())).map((d) => d.id))
  } catch {
    const me = auth.currentUser?.uid
    return new Set(me && teaches((await getDoc(doc(db, 'roles', me))).data()) ? [me] : [])
  }
}

/** הפעילות של תלמיד מהיום from והלאה, לפי יום */
export async function loadDays(uid: string, from: string): Promise<Record<string, DayActivity>> {
  const found = await getDocs(query(collection(db, 'users', uid, 'days'), where(documentId(), '>=', from)))
  return Object.fromEntries(found.docs.map((d) => [d.id, (d.data().hours ?? {}) as DayActivity]))
}

export async function loadAnswers(uid: string, count: number): Promise<SavedAnswer[]> {
  const found = await getDocs(query(collection(db, 'users', uid, 'answers'), orderBy('at', 'desc'), limit(count)))
  return found.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedAnswer, 'id'>) }))
}

/** הכיתות שמלמדים, מהוותיקה לחדשה, עם קישורי ההזמנה שלהן */
export async function loadClasses(role: Role): Promise<ClassInfo[]> {
  const found = await Promise.all(
    role.classIds.map(async (id) => {
      const [info, codes] = await Promise.all([getDoc(doc(db, 'classes', id)), getDocs(query(collection(db, 'classCodes'), where('classId', '==', id)))])
      return { info, codes: codes.docs.map((c) => c.id) }
    }),
  )
  return found
    .filter((c) => c.info.exists())
    .sort((a, b) => byAge(a.info, b.info))
    .map((c) => ({ id: c.info.id, name: c.info.data()!.name as string, codes: c.codes }))
}

type Dated = { data: () => { createdAt?: Timestamp | null } | undefined }
const byAge = (a: Dated, b: Dated) => (a.data()?.createdAt?.toMillis() ?? Infinity) - (b.data()?.createdAt?.toMillis() ?? Infinity)

/** בלי אותיות וספרות שקל להתבלבל ביניהן, כמו O ו־0 */
export function newCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return [...crypto.getRandomValues(new Uint8Array(8))].map((n) => letters[n % letters.length]).join('')
}

/** קוד חדש מבטל את הקודם. מי שכבר הצטרף נשאר בכיתה. */
export async function replaceCode(info: ClassInfo) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'classCodes', newCode()), { classId: info.id, className: info.name })
  for (const code of info.codes) batch.delete(doc(db, 'classCodes', code))
  await batch.commit()
}
