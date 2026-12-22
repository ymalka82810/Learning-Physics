import { deleteUser, GoogleAuthProvider, reauthenticateWithPopup, type User } from 'firebase/auth'
import { collection, deleteDoc, doc, getDocs, query, where, writeBatch, type DocumentReference } from 'firebase/firestore'
import { db, LOCAL } from '../shared/firebase'

async function deleteAll(refs: DocumentReference[]) {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db)
    for (const ref of refs.slice(i, i + 400)) batch.delete(ref)
    await batch.commit()
  }
}

/** מוחק את כל הנתונים ואז את החשבון. גוגל דורשת כניסה מחדש לפני מחיקה, ולכן היא באה ראשונה. */
export async function deleteAccount(user: User) {
  if (!LOCAL) await reauthenticateWithPopup(user, new GoogleAuthProvider())
  const inquiries = await getDocs(query(collection(db, 'inquiries'), where('uid', '==', user.uid)))
  for (const inquiry of inquiries.docs) {
    // התשובות נמחקות קודם, כי ההרשאה למחוק אותן תלויה בפנייה עצמה
    const replies = await getDocs(collection(inquiry.ref, 'replies'))
    await deleteAll(replies.docs.map((r) => r.ref))
    await deleteDoc(inquiry.ref)
  }
  const answers = await getDocs(collection(db, 'users', user.uid, 'answers'))
  await deleteAll(answers.docs.map((a) => a.ref))
  await deleteDoc(doc(db, 'roles', user.uid))
  await deleteDoc(doc(db, 'users', user.uid))
  await deleteUser(user)
}
