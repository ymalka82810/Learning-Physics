import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useEffect } from 'react'
import { loadClassStudents } from '../admin/data'
import { syncCards } from '../game/missingCards'
import { db } from '../shared/firebase'
import type { Role } from '../shared/types'
import { summarise } from './stats'

/**
 * מחשב את המספרים של כיתה אחת ושומר אותם, ומשלים כרטיסים בדירוג לתלמידים שאין להם. רק למורה שלה.
 * נקרא כשהמורה פותח את האתר וכשהוא מאשר תלמידים, כך שמי שאושר מופיע בדירוג מיד, עם אפס.
 */
export function refreshSummary(classId: string) {
  loadClassStudents(classId)
    .then((students) => {
      // כישלון בכרטיסים לא עוצר את שמירת המספרים
      syncCards(classId, students).catch((e) => console.warn('card', e))
      return setDoc(doc(db, 'classes', classId, 'summary', 'stats'), { ...summarise(students, Date.now()), at: serverTimestamp() })
    })
    .catch((e) => console.warn('summary', e))
}

/**
 * אין שרת, ומנהל האתר לא קורא תלמידים. לכן האתר של המורה מחשב את המספרים של כל כיתה שלו
 * ושומר אותם, בלי שמות, בכל פעם שהוא נפתח ואחרי שהוא מאשר תלמידים.
 */
export function useClassSummaries(role: Role | null) {
  const key = role?.classIds.join() ?? ''
  useEffect(() => {
    for (const classId of role?.classIds ?? []) refreshSummary(classId)
  }, [key])
}
