import { collection, doc, getDocs, setDoc } from 'firebase/firestore'
import { loadClassStudents } from '../admin/data'
import { db } from '../shared/firebase'
import { buildCard } from './card'

/**
 * הכרטיס בדירוג נשמר כשהתלמיד עצמו נכנס לאתר, ולכן מי שאושר ועוד לא נכנס מאז היה חסר בלוח.
 * כאן המורה (או מנהל האתר) מוסיף את מי שחסר, בלי סטטיסטיקות. כרטיס קיים לא נדרס.
 */
export async function addMissingCards(classId: string) {
  const [students, cards] = await Promise.all([loadClassStudents(classId), getDocs(collection(db, 'classes', classId, 'players'))])
  const has = new Set(cards.docs.map((d) => d.id))
  await Promise.all(
    students.filter((s) => !has.has(s.uid)).map((s) => setDoc(doc(db, 'classes', classId, 'players', s.uid), buildCard(s, []))),
  )
}
