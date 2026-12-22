import { collection, deleteDoc, doc, getDocs, query, serverTimestamp, setDoc, where, writeBatch } from 'firebase/firestore'
import { db } from '../shared/firebase'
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

export async function loadClasses(): Promise<ClassInfo[]> {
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

export async function loadRoles(): Promise<Record<string, Role>> {
  const roles = await getDocs(collection(db, 'roles'))
  return Object.fromEntries(roles.docs.map((r) => [r.id, r.data() as Role]))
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

export async function setRole(uid: string, role: Role | null) {
  if (role) await setDoc(doc(db, 'roles', uid), role)
  else await deleteDoc(doc(db, 'roles', uid))
}
