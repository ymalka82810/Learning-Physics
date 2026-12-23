import { deleteDoc, doc, getDoc, updateDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { deleteMyVotes } from '../chat/chat'
import { db } from '../shared/firebase'

export const normalizeCode = (raw: string) => raw.trim().toUpperCase().replace(/[\s-]/g, '')

/** מחזיר false אם אין כיתה עם הקוד הזה. */
export async function joinClass(uid: string, rawCode: string) {
  const code = normalizeCode(rawCode)
  if (!/^[A-Z0-9]{6,20}$/.test(code)) return false
  const found = await getDoc(doc(db, 'classCodes', code))
  if (!found.exists()) return false
  await updateDoc(doc(db, 'users', uid), { classId: found.data().classId, joinCode: code })
  return true
}

/** מוחק את הכרטיס של המשתמש מרשימת הכיתה. */
export async function deleteCard(classId: string, uid: string) {
  try {
    await deleteDoc(doc(db, 'classes', classId, 'players', uid))
  } catch (e) {
    // אין הרשאה רק כשכללי האבטחה עם הכרטיסים עוד לא פורסמו, ואז גם אין כרטיס
    if ((e as { code?: string }).code !== 'permission-denied') throw e
  }
}

export async function leaveClass(uid: string, classId: string) {
  // לפני היציאה, כי אחריה כבר אין גישה לסקרים
  await deleteMyVotes(classId, uid)
  await updateDoc(doc(db, 'users', uid), { classId: null, joinCode: null })
  // אחרי היציאה, כי כל עוד הוא בכיתה האתר יוצר את הכרטיס מחדש
  await deleteCard(classId, uid)
}

export function useClassName(classId: string | null) {
  const [name, setName] = useState<string | null>(null)
  useEffect(() => {
    if (!classId) return setName(null)
    let active = true
    getDoc(doc(db, 'classes', classId))
      .then((s) => active && setName((s.data()?.name as string | undefined) ?? null))
      .catch(console.error)
    return () => {
      active = false
    }
  }, [classId])
  return name
}
