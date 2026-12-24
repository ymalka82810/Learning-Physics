import { collection, deleteDoc, doc, getDocs, query, updateDoc, where, type Query } from 'firebase/firestore'
import { deleteClassChat } from '../chat/chat'
import { db } from '../shared/firebase'
import { deleteTask } from '../tasks/data'
import { deleteExam, examsQuery } from '../tasks/examData'
import { cancelInvite, loadClassMembers, loadManagers, setManager } from './data'

// אחת אחת, כי כללי האבטחה מגבילים כמה בדיקות אפשר בפעולה אחת
async function deleteFound(source: Query) {
  for (const found of (await getDocs(source)).docs) await deleteDoc(found.ref)
}

/**
 * למנהל הראשי בלבד. מוחק את הכיתה וכל מה שבתוכה, ומוציא ממנה את התלמידים. החשבונות שלהם נשארים.
 * מסמך הכיתה נמחק אחרון, ולכן אם משהו נכשל באמצע אפשר להפעיל שוב.
 */
export async function deleteClass(classId: string) {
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
  // מי שלימד רק את הכיתה הזאת מפסיק להיות מורה
  for (const role of (await getDocs(collection(db, 'roles'))).docs) await setManager(role.id, classId, false)
  for (const email of (await loadManagers(classId)).invited) await cancelInvite(email, classId)
  await deleteDoc(doc(db, 'classes', classId))
}
