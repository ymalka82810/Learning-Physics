import type { User } from 'firebase/auth'
import { arrayUnion, doc, getDoc, setDoc, writeBatch } from 'firebase/firestore'
import { db } from '../shared/firebase'
import { inviteId } from './inviteId'

/** מינוי מורה שעוד לא נכנס לאתר, במסמך teacherInvites/<inviteId>. נמחק כשהוא נכנס */
export interface TeacherInvite {
  /** כמו שהוקלד, להצגה */
  email: string
  classIds: string[]
}

export const inviteRef = (email: string) => doc(db, 'teacherInvites', inviteId(email))

export const saveInvite = (email: string, classId: string) => setDoc(inviteRef(email), { email: email.trim(), classIds: arrayUnion(classId) }, { merge: true })

/** מי שמונה מראש מקבל את התפקיד בכניסה. כישלון כאן לא חוסם את הכניסה, והמינוי נשאר לפעם הבאה. */
export async function claimInvite(user: User) {
  if (!user.email) return
  try {
    const found = await getDoc(inviteRef(user.email))
    if (!found.exists()) return
    const batch = writeBatch(db)
    batch.set(doc(db, 'roles', user.uid), { role: 'class', classIds: (found.data() as TeacherInvite).classIds })
    batch.delete(found.ref)
    await batch.commit()
  } catch (e) {
    console.error(e)
  }
}
