import { doc, getDoc, updateDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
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
