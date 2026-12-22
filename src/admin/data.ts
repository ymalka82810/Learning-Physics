import { collection, doc, getDoc, getDocs, query, serverTimestamp, where, writeBatch } from 'firebase/firestore'
import { auth, db } from '../shared/firebase'
import { OWNER_UID } from '../shared/owner'
import type { Profile, Role } from '../shared/types'

export interface Student extends Profile {
  uid: string
}
export interface ClassInfo {
  id: string
  name: string
  codes: string[]
}

export async function loadStudents(role: Role): Promise<Student[]> {
  const users = collection(db, 'users')
  const found = await getDocs(role.role === 'head' ? users : query(users, where('classId', '==', role.classId)))
  return found.docs
    .map((d) => ({ uid: d.id, ...(d.data() as Profile) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'he'))
}

/** מי שמנהל יכול לכתוב לו: כל המשתמשים שלו, חוץ ממנהלים. */
export async function loadPeople(role: Role): Promise<Student[]> {
  const [people, roles] = await Promise.all([
    loadStudents(role),
    // רק מנהל ראשי רואה את רשימת התפקידים. אצל מנהל כיתה כללי האבטחה חוסמים את השליחה
    role.role === 'head' ? getDocs(collection(db, 'roles')).then((s) => s.docs.map((d) => d.id)) : Promise.resolve([] as string[]),
  ])
  return people.filter((p) => p.uid !== OWNER_UID && p.uid !== auth.currentUser?.uid && !roles.includes(p.uid))
}

/** מנהל כיתה מקבל רק את הכיתה שלו, בלי הקודים. */
export async function loadClasses(role: Role): Promise<ClassInfo[]> {
  if (role.role === 'class') {
    const own = await getDoc(doc(db, 'classes', role.classId))
    return own.exists() ? [{ id: own.id, name: own.data().name as string, codes: [] }] : []
  }
  const [classes, codes] = await Promise.all([
    getDocs(collection(db, 'classes')),
    getDocs(collection(db, 'classCodes')),
  ])
  return classes.docs.map((c) => ({
    id: c.id,
    name: c.data().name as string,
    codes: codes.docs.filter((code) => code.data().classId === c.id).map((code) => code.id),
  }))
}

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
}

/** קוד חדש מבטל את הקודם. מי שכבר הצטרף נשאר בכיתה. */
export async function replaceCode(info: ClassInfo) {
  const batch = writeBatch(db)
  batch.set(doc(db, 'classCodes', newCode()), { classId: info.id, className: info.name })
  for (const code of info.codes) batch.delete(doc(db, 'classCodes', code))
  await batch.commit()
}
