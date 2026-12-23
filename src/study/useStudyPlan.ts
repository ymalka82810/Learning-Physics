import { doc, onSnapshot } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState } from 'react'
import { db } from '../shared/firebase'
import type { StudyPlan } from './plan'

/** ציר הלימוד של כיתה, מתעדכן בזמן אמת. undefined עד שהוא נטען, ו־null כשאין */
export function useClassPlan(classId: string | null): StudyPlan | null | undefined {
  const [found, setFound] = useState<{ classId: string; plan: StudyPlan | null }>()
  useEffect(() => {
    if (!classId) return
    return onSnapshot(
      doc(db, 'classes', classId),
      (s) => setFound({ classId, plan: (s.data()?.plan as StudyPlan | undefined) ?? null }),
      (e) => {
        // תקלה בטעינה לא נועלת לאף אחד את התרגול
        console.warn('plan', e)
        setFound({ classId, plan: null })
      },
    )
  }, [classId])
  if (!classId) return null
  return found?.classId === classId ? found.plan : undefined
}

/** הציר של הכיתה של המשתמש, לכל המסכים */
export const PlanContext = createContext<StudyPlan | null | undefined>(null)
export const useStudyPlan = () => useContext(PlanContext)
