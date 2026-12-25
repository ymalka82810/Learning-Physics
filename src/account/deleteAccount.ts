import { deleteUser, GoogleAuthProvider, reauthenticateWithPopup, type User } from 'firebase/auth'
import { collection, deleteDoc, doc, getDocs, query, updateDoc, where, writeBatch, type DocumentReference } from 'firebase/firestore'
import { deleteMyChat, deleteMyVotes } from '../chat/chat'
import { forgetPush } from '../push/push'
import { db, LOCAL } from '../shared/firebase'
import { deleteMyWork, myExamIds } from '../tasks/data'
import { deleteCard } from './classes'

async function deleteAll(refs: DocumentReference[]) {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db)
    for (const ref of refs.slice(i, i + 400)) batch.delete(ref)
    await batch.commit()
  }
}

/**
 * chatClassIds: כל הכיתות שהמשתמש פתח בהן צ'אט, גם אם כבר יצא מהן.
 * מוחק את כל הנתונים ואז את החשבון. גוגל דורשת כניסה מחדש לפני מחיקה, ולכן היא באה ראשונה.
 */
export async function deleteAccount(user: User, classId: string | null, admin: boolean, chatClassIds: string[]) {
  if (!LOCAL) await reauthenticateWithPopup(user, new GoogleAuthProvider())
  const inquiries = await getDocs(query(collection(db, 'inquiries'), where('uid', '==', user.uid)))
  for (const inquiry of inquiries.docs) {
    // התשובות נמחקות קודם, כי ההרשאה למחוק אותן תלויה בפנייה עצמה
    const replies = await getDocs(collection(inquiry.ref, 'replies'))
    await deleteAll(replies.docs.map((r) => r.ref))
    await deleteDoc(inquiry.ref)
  }
  if (admin) {
    try {
      const news = await getDocs(query(collection(db, 'news'), where('uid', '==', user.uid)))
      await deleteAll(news.docs.map((n) => n.ref))
    } catch (e) {
      // אין הרשאה רק כשכללי האבטחה עם ההודעות לכיתה עוד לא פורסמו, ואז גם אין הודעות
      if ((e as { code?: string }).code !== 'permission-denied') throw e
    }
  }
  // נטען לפני מחיקת התפקיד, כי אחריה אין הרשאה לראות את רשימת הכיתות
  const classIds = new Set(classId ? [classId] : [])
  if (admin) {
    try {
      for (const found of (await getDocs(collection(db, 'classes'))).docs) classIds.add(found.id)
    } catch (e) {
      // מנהל של כיתה אחת לא רואה את הרשימה, ואין לו כרטיסים בכיתות אחרות
      if ((e as { code?: string }).code !== 'permission-denied') throw e
    }
  }
  const all = new Set([...classIds, ...chatClassIds])
  const examIds = new Map<string, string[]>()
  for (const id of all) {
    await deleteMyVotes(id, user.uid)
    examIds.set(id, await myExamIds(id))
  }
  // הודעות ישנות, ותשובות למטלות ולמבחנים, אפשר למחוק רק מחוץ לכיתה
  if (classId) await updateDoc(doc(db, 'users', user.uid), { classId: null, joinCode: null })
  for (const id of all) {
    await deleteMyChat(id, user.uid)
    await deleteMyWork(id, user.uid, examIds.get(id)!)
  }
  const answers = await getDocs(collection(db, 'users', user.uid, 'answers'))
  await deleteAll(answers.docs.map((a) => a.ref))
  const days = await getDocs(collection(db, 'users', user.uid, 'days'))
  await deleteAll(days.docs.map((d) => d.ref))
  await deleteDoc(doc(db, 'joinRequests', user.uid))
  await deleteDoc(doc(db, 'roles', user.uid))
  await deleteDoc(doc(db, 'users', user.uid))
  // אחרי הפרופיל, כי כל עוד הוא קיים האתר יוצר את הכרטיס מחדש
  for (const id of classIds) await deleteCard(id, user.uid)
  await forgetPush()
  await deleteUser(user)
}
