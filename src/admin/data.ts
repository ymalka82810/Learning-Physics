import { arrayRemove, collection, deleteDoc, deleteField, doc, documentId, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, where, writeBatch } from 'firebase/firestore'
import type { Difficulty } from '../questions/types'
import { auth, db } from '../shared/firebase'
import { OWNER_UID } from '../shared/owner'
import { inviteId } from '../account/inviteId'
import { readRole } from '../account/session'
import { inviteRef, saveInvite, type TeacherInvite } from '../account/teacherInvites'
import type { DayActivity, Profile, Role, SavedRole, Time } from '../shared/types'

export interface Student extends Profile {
  uid: string
}
export interface ClassInfo {
  id: string
  name: string
  codes: string[]
  /** עד מתי נכנסים בקישור בלי אישור. חסר כשהכניסה לא נפתחה, ויכול להיות בעבר */
  openUntil?: Time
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

export async function loadStudents(role: Role): Promise<Student[]> {
  const users = collection(db, 'users')
  const found = await getDocs(role.role === 'head' ? users : query(users, where('classId', 'in', role.classIds)))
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

/** רק מנהל ראשי רואה את כל התפקידים. מורה של כיתה יודע רק על עצמו. */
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

/** הכיתות שמנהלים, מהוותיקה לחדשה. מנהל כיתה מקבל רק את שלו, בלי הקודים. */
export async function loadClasses(role: Role): Promise<ClassInfo[]> {
  if (role.role === 'class') {
    const own = await Promise.all(role.classIds.map((id) => getDoc(doc(db, 'classes', id))))
    return own
      .filter((c) => c.exists())
      .sort(byAge)
      .map((c) => ({ id: c.id, name: c.data()!.name as string, codes: [] }))
  }
  const [classes, codes] = await Promise.all([
    getDocs(collection(db, 'classes')),
    getDocs(collection(db, 'classCodes')),
  ])
  return classes.docs.sort(byAge).map((c) => ({
    id: c.id,
    name: c.data().name as string,
    codes: codes.docs.filter((code) => code.data().classId === c.id).map((code) => code.id),
    openUntil: codes.docs.find((code) => code.data().classId === c.id)?.data().openUntil as Time | undefined,
  }))
}

type Dated = { data: () => { createdAt?: Timestamp | null } | undefined }
const byAge = (a: Dated, b: Dated) => (a.data()?.createdAt?.toMillis() ?? Infinity) - (b.data()?.createdAt?.toMillis() ?? Infinity)

/** בלי אותיות וספרות שקל להתבלבל ביניהן, כמו O ו־0 */
function newCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return [...crypto.getRandomValues(new Uint8Array(8))].map((n) => letters[n % letters.length]).join('')
}

export async function createClass(name: string) {
  const ref = doc(collection(db, 'classes'))
  const batch = writeBatch(db)
  batch.set(ref, { name: name.trim(), createdAt: serverTimestamp() })
  batch.set(doc(db, 'classCodes', newCode()), { classId: ref.id, className: name.trim() })
  await batch.commit()
  return ref.id
}

/** קוד חדש מבטל את הקודם. מי שכבר הצטרף נשאר בכיתה. */
export async function replaceCode(info: ClassInfo) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'classCodes', newCode()), { classId: info.id, className: info.name })
  for (const code of info.codes) batch.delete(doc(db, 'classCodes', code))
  await batch.commit()
}

/** כל מי שיש לו את הקישור נכנס בלי אישור, עד שהזמן נגמר. */
export const openJoining = (info: ClassInfo, hours: number) =>
  updateDoc(doc(db, 'classCodes', info.codes[0]!), { openUntil: Timestamp.fromMillis(Date.now() + hours * 3_600_000) })

export const closeJoining = (info: ClassInfo) => updateDoc(doc(db, 'classCodes', info.codes[0]!), { openUntil: deleteField() })

/** מי מנהל את הכיתה, מי מונה ועוד לא נכנס, ומי אפשר למנות: כל מי שנכנס לאתר, חוץ ממנהלים ראשיים. למנהל ראשי בלבד. */
export async function loadManagers(classId: string): Promise<{ managers: Person[]; others: Person[]; invited: string[] }> {
  const [people, roles, invites] = await Promise.all([
    loadStudents({ role: 'head' }),
    getDocs(collection(db, 'roles')),
    getDocs(query(collection(db, 'teacherInvites'), where('classIds', 'array-contains', classId))),
  ])
  const byUid = new Map(roles.docs.map((d) => [d.id, readRole(d.data() as SavedRole)]))
  const free = people.filter((p) => p.uid !== OWNER_UID && byUid.get(p.uid)?.role !== 'head')
  const manages = ({ uid }: Person) => {
    const role = byUid.get(uid)
    return role?.role === 'class' && role.classIds.includes(classId)
  }
  return { managers: free.filter(manages), others: free.filter((p) => !manages(p)), invited: invites.docs.map((d) => (d.data() as TeacherInvite).email) }
}

/** ממנה מנהל לכיתה או מבטל, בלי לגעת בכיתות האחרות שלו. */
export async function setManager(uid: string, classId: string, on: boolean) {
  const ref = doc(db, 'roles', uid)
  const role = readRole((await getDoc(ref)).data() as SavedRole | undefined)
  if (role?.role === 'head') return
  const rest = (role?.classIds ?? []).filter((id) => id !== classId)
  const classIds = on ? [...rest, classId] : rest
  if (classIds.length > 0) await setDoc(ref, { role: 'class', classIds })
  else await deleteDoc(ref)
}

/** ממנה לפי כתובת הדואר של חשבון גוגל. מי שכבר נכנס לאתר מתמנה מיד, והאחרים בכניסה הראשונה. */
export async function appointByEmail(email: string, classId: string) {
  const known = (await loadStudents({ role: 'head' })).find((p) => inviteId(p.email) === inviteId(email))
  if (known) await setManager(known.uid, classId, true)
  else await saveInvite(email, classId)
}

export async function cancelInvite(email: string, classId: string) {
  const ref = inviteRef(email)
  const classIds = ((await getDoc(ref)).data() as TeacherInvite | undefined)?.classIds ?? []
  if (classIds.some((id) => id !== classId)) await updateDoc(ref, { classIds: arrayRemove(classId) })
  else await deleteDoc(ref)
}
