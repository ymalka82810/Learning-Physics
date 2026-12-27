import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useEffect } from 'react'
import { loadClassStudents } from '../admin/data'
import { db } from '../shared/firebase'
import type { Role } from '../shared/types'
import { summarise } from './stats'

/**
 * אין שרת, ומנהל האתר לא קורא תלמידים. לכן האתר של המורה מחשב את המספרים של כל כיתה שלו
 * ושומר אותם, בלי שמות, בכל פעם שהוא נפתח.
 */
export function useClassSummaries(role: Role | null) {
  const key = role?.classIds.join() ?? ''
  useEffect(() => {
    for (const classId of role?.classIds ?? []) {
      loadClassStudents(classId)
        .then((students) => setDoc(doc(db, 'classes', classId, 'summary', 'stats'), { ...summarise(students, Date.now()), at: serverTimestamp() }))
        .catch((e) => console.warn('summary', e))
    }
  }, [key])
}
