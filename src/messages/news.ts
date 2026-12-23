import { collection, deleteDoc, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import type { Session } from '../account/session'
import { db } from '../shared/firebase'
import type { News, Profile } from '../shared/types'

/*
 * הודעות של מנהל לכיתה שלמה, מלפני שהיה צ'אט. אפשר עדיין לקרוא ולמחוק אותן, וחדשות נכתבות בצ'אט.
 */
const all = collection(db, 'news')

/** תלמיד מקבל את ההודעות של הכיתה שלו, ומנהל את אלה של הכיתות שהוא מנהל. */
export function useNews({ role, profile }: Session) {
  // מנהל כיתה שלומד בכיתה אחרת מקבל גם את ההודעות שלה
  const classIds = [...new Set([...(role?.role === 'class' ? role.classIds : []), ...(profile.classId ? [profile.classId] : [])])]
  const scope = role?.role === 'head' ? 'all' : classIds.join()
  const [items, setItems] = useState<News[]>([])
  useEffect(() => {
    setItems([])
    if (!scope) return
    return onSnapshot(
      scope === 'all' ? all : query(all, where('classId', 'in', classIds)),
      (s) => {
        const list = s.docs.map((d) => ({ id: d.id, ...d.data() }) as News)
        const time = (n: News) => n.at?.toMillis() ?? Infinity
        setItems(list.sort((a, b) => time(b) - time(a)))
      },
      console.error,
    )
  }, [scope])
  return items
}

/** הודעה שהגיעה אחרי הפעם האחרונה שההודעות נפתחו */
export const isUnread = (news: News, seen: Profile['newsSeen']) => (news.at?.toMillis() ?? Infinity) > (seen?.toMillis() ?? 0)

export const markNewsSeen = (uid: string) => updateDoc(doc(db, 'users', uid), { newsSeen: serverTimestamp() })

export const deleteNews = (id: string) => deleteDoc(doc(db, 'news', id))
