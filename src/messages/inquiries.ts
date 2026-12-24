import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Query,
} from 'firebase/firestore'
import { useEffect, useState } from 'react'
import type { Session } from '../account/session'
import { db } from '../shared/firebase'
import type { AttachedQuestion, Inquiry, InquiryStatus, InquiryType, Reply } from '../shared/types'

export const TYPE_NAMES: Record<InquiryType, string> = {
  mistake: 'טעות בשאלה',
  physics: 'שאלה בפיזיקה',
  bug: 'תקלה',
  idea: 'הצעה',
  personal: 'הודעה בפרטי',
}

const all = collection(db, 'inquiries')

/** צוות האתר: מי שקורא את הפניות ועונה. אין לזה קשר לכיתה או לתפקיד בה */
export const isSiteStaff = ({ role }: Session) => role?.role === 'head'

function useInquiries(source: Query | null, key: string) {
  const [items, setItems] = useState<Inquiry[] | null>(null)
  useEffect(() => {
    if (!source) return
    setItems(null)
    return onSnapshot(
      source,
      (s) => {
        const list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as Inquiry)
        // המיון כאן, כדי שלא יהיה צורך להקים אינדקס במסד הנתונים
        const time = (i: Inquiry) => i.updatedAt?.toMillis() ?? Infinity
        setItems(list.sort((a, b) => time(b) - time(a)))
      },
      console.error,
    )
    // key מזהה את השאילתה, והאובייקט עצמו נוצר מחדש בכל ציור
  }, [key])
  return items
}

export const useMyInquiries = (uid: string) => useInquiries(query(all, where('uid', '==', uid)), uid)

/** כל הפניות, רק אצל צוות האתר. מורה של כיתה לא רואה אותן, ופונה לאתר כמו כולם */
export function useInbox(session: Session) {
  const staff = isSiteStaff(session)
  return useInquiries(staff ? all : null, staff ? 'head' : 'none')
}

/** התשובות של כמה פניות, לפי פנייה */
export function useReplies(ids: string[]) {
  const [items, setItems] = useState<Record<string, Reply[]>>({})
  const key = ids.join()
  useEffect(() => {
    const stops = ids.map((id) => {
      let stop = () => {}
      let again: ReturnType<typeof setTimeout>
      const listen = (tries: number) => {
        stop = onSnapshot(
          collection(db, 'inquiries', id, 'replies'),
          (s) => setItems((old) => ({ ...old, [id]: s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) }) as Reply) })),
          // פנייה שנשלחה ממש עכשיו עוד לא הגיעה לשרת, והוא מסרב לקרוא את התשובות שלה
          (e) => (tries > 0 ? (again = setTimeout(listen, 1500, tries - 1)) : console.error(e)),
        )
      }
      listen(5)
      return () => {
        clearTimeout(again)
        stop()
      }
    })
    return () => stops.forEach((stop) => stop())
  }, [key])
  return items
}

export async function sendInquiry(
  { user, profile }: Session,
  input: { type: InquiryType; text: string; question: AttachedQuestion | null },
) {
  await addDoc(all, {
    uid: user.uid,
    name: profile.name,
    classId: profile.classId,
    type: input.type,
    text: input.text.trim(),
    status: 'new',
    ownerSeen: true,
    question: input.question,
    device: input.type === 'bug' ? navigator.userAgent.slice(0, 300) : null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

/** צוות האתר פותח שיחה עם משתמש. היא נשמרת כמו פנייה של התלמיד, ולכן הוא יכול לענות בה. */
export async function sendPersonal({ user, profile }: Session, to: { uid: string; name: string; classId: string | null }, text: string) {
  await addDoc(all, {
    uid: to.uid,
    name: to.name,
    classId: to.classId,
    from: { uid: user.uid, name: profile.name },
    type: 'personal',
    text: text.trim(),
    status: 'answered',
    ownerSeen: false,
    question: null,
    device: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function sendReply({ user, profile }: Session, inquiry: Inquiry, text: string, fromAdmin: boolean) {
  const ref = doc(db, 'inquiries', inquiry.id)
  const batch = writeBatch(db)
  batch.set(doc(collection(ref, 'replies')), {
    uid: user.uid,
    name: profile.name,
    fromAdmin,
    text: text.trim(),
    at: serverTimestamp(),
  })
  batch.update(ref, { status: fromAdmin ? 'answered' : 'new', ownerSeen: !fromAdmin, updatedAt: serverTimestamp() })
  await batch.commit()
}

export const setStatus = (id: string, status: InquiryStatus) => updateDoc(doc(db, 'inquiries', id), { status })
export const markSeen = (id: string) => updateDoc(doc(db, 'inquiries', id), { ownerSeen: true })
