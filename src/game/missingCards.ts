import { collection, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore'
import { loadClassStudents, type Student } from '../admin/data'
import { db } from '../shared/firebase'
import { buildCard } from './card'

/**
 * הכרטיס בדירוג נשמר כשהתלמיד עצמו נכנס לאתר. לכן מי שאושר ועוד לא נכנס מאז היה חסר בלוח,
 * ומי שלא נכנס מאז שחוקי הניקוד השתנו הופיע עם הנקודות הישנות, בזמן שאצל המורה כבר חושבו החדשות.
 * כאן המורה (או מנהל האתר) מוסיף את מי שחסר, בלי סטטיסטיקות, ומעדכן נקודות ותפוחים שהתיישנו.
 * בכרטיס קיים משתנים רק הם.
 */
export async function syncCards(classId: string, known?: readonly Student[]) {
  const [students, cards] = await Promise.all([known ?? loadClassStudents(classId), getDocs(collection(db, 'classes', classId, 'players'))])
  const saved = new Map(cards.docs.map((d) => [d.id, d.data() as { points: number; apples?: number }]))
  await Promise.all(
    students.map((s) => {
      const ref = doc(db, 'classes', classId, 'players', s.uid)
      const card = buildCard(s, [])
      if (!saved.has(s.uid)) return setDoc(ref, card)
      const old = saved.get(s.uid)!
      if (old.points !== card.points || old.apples !== card.apples) return updateDoc(ref, { points: card.points, apples: card.apples })
    }),
  )
}
