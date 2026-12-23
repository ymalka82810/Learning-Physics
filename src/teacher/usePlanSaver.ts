import { doc, updateDoc } from 'firebase/firestore'
import { useState } from 'react'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'

/** שומר שינוי במה שפתוח לכיתה. נשמר מיד, ורק השדה שהשתנה, כדי ששני מנהלים לא ידרסו זה את זה */
export function usePlanSaver(classId: string) {
  const [error, setError] = useState<string | null>(null)
  function save(change: Record<string, unknown>) {
    setError(null)
    updateDoc(doc(db, 'classes', classId), change).catch((e) => setError(`השינוי לא נשמר. ${errorText(e) ?? ''}`))
  }
  return { error, save }
}
