import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where, type Query } from 'firebase/firestore'
import { readRole } from '../account/session'
import { deleteClassChat } from '../chat/chat'
import { db } from '../shared/firebase'
import type { SavedRole } from '../shared/types'
import { deleteTask } from '../tasks/data'
import { deleteExam, examsQuery } from '../tasks/examData'
import { loadClassMembers } from './data'

// אחת אחת, כי כללי האבטחה מגבילים כמה בדיקות אפשר בפעולה אחת
async function deleteFound(source: Query) {
  for (const found of (await getDocs(source)).docs) await deleteDoc(found.ref)
}

/**
 * למורה הכיתה. מוחק את הכיתה וכל מה שבתוכה, ומוציא ממנה את התלמידים. החשבונות שלהם נשארים.
 * מסמך הכיתה נמחק אחרון, ולכן אם משהו נכשל באמצע אפשר להפעיל שוב.
 */
export async function deleteClass(uid: string, classId: string) {
  const inClass = (name: string) => query(collection(db, name), where('classId', '==', classId))
  // קודם סוגרים את הדרך פנימה, ואז מוציאים את התלמידים, כדי שלא ייכתב שום דבר חדש בזמן המחיקה
  await deleteFound(inClass('classCodes'))
  await deleteFound(inClass('joinRequests'))
  for (const student of await loadClassMembers(classId)) await updateDoc(doc(db, 'users', student.uid), { classId: null, joinCode: null })
  await deleteFound(collection(db, 'classes', classId, 'players'))
  for (const task of (await getDocs(collection(db, 'classes', classId, 'tasks'))).docs) await deleteTask(classId, task.id)
  await deleteFound(collection(db, 'classes', classId, 'taskResults'))
  for (const exam of (await getDocs(examsQuery(classId))).docs) await deleteExam(classId, exam.id)
  await deleteClassChat(classId)
  await deleteFound(inClass('news'))
  await deleteDoc(doc(db, 'classes', classId, 'summary', 'stats'))
  await deleteDoc(doc(db, 'classes', classId))
  // אחרי הכיתה, כי התפקיד הוא שמרשה למחוק אותה
  const ref = doc(db, 'roles', uid)
  const role = readRole((await getDoc(ref)).data() as SavedRole | undefined)
  if (!role) return
  const classIds = role.classIds.filter((id) => id !== classId)
  if (classIds.length > 0) await setDoc(ref, { role: 'class', classIds })
  else await deleteDoc(ref)
}
