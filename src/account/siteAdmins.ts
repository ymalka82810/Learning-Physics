import type { User } from 'firebase/auth'
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../shared/firebase'

/*
 * מנהלי אתר נוספים: siteAdmins/{כתובת דואר באותיות קטנות}. הכתובות נמצאות רק במסד הנתונים.
 * ההרשאות נאכפות ב־firestore.rules.
 */

export const adminKey = (email: string) => email.trim().toLowerCase()
/** מה שאפשר לשמור כמזהה של מסמך */
export const isEmail = (email: string) => /^[^\s/@]+@[^\s/@]+\.[^\s/@]+$/.test(email)

const ref = (email: string) => doc(db, 'siteAdmins', adminKey(email))

/** האם המשתמש ברשימה. undefined עד שיודעים */
export function useSiteAdmin(user: User | null | undefined) {
  const [found, setFound] = useState<{ uid: string; listed: boolean }>()
  useEffect(() => {
    if (!user) return
    const set = (listed: boolean) => setFound({ uid: user.uid, listed })
    if (!user.email) return set(false)
    return onSnapshot(
      ref(user.email),
      (s) => set(s.exists()),
      () => set(false),
    )
  }, [user])
  return user && found?.uid === user.uid ? found.listed : undefined
}

/** כל המנהלים שנוספו, למנהל הראשי */
export function useSiteAdmins() {
  const [emails, setEmails] = useState<string[]>([])
  useEffect(() => onSnapshot(collection(db, 'siteAdmins'), (s) => setEmails(s.docs.map((d) => d.id).sort()), console.error), [])
  return emails
}

export const addSiteAdmin = (email: string) => setDoc(ref(email), { at: serverTimestamp() })
export const removeSiteAdmin = (email: string) => deleteDoc(ref(email))
