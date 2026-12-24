import { doc, onSnapshot } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { toNotation, type Notation } from '../questions/notation'
import { db } from '../shared/firebase'
import { currentNotation, setNotation } from '../shared/notation'

/** הסימונים שהמורה קבע לכיתה, מתעדכנים בזמן אמת. בלי כיתה: הסימונים הנפוצים */
export function useClassNotation(classId: string | null): Notation {
  const [notation, show] = useState(currentNotation)
  useEffect(() => {
    const use = (saved: unknown) => {
      setNotation(toNotation(saved))
      show(currentNotation())
    }
    if (!classId) return use({})
    return onSnapshot(
      doc(db, 'classes', classId),
      (s) => use(s.data()?.notation),
      // בלי רשת נשארים עם העותק האחרון
      (e) => console.warn('notation', e),
    )
  }, [classId])
  return notation
}
