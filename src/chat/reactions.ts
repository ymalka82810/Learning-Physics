import { collection, deleteField, doc, FieldPath, getDocs, query, updateDoc, where } from 'firebase/firestore'
import type { Session } from '../account/session'
import { db } from '../shared/firebase'

/** תגובה אחת לכל אדם על הודעה, ונשמרת בהודעה עצמה. כך היא מגיעה יחד איתה, בלי קריאות נוספות */
export type Reactions = Record<string, { emoji: string; name: string }>

/** לחיצה על התגובה שכבר שלי מבטלת אותה */
export function react({ user, profile }: Session, path: string, emoji: string, mine: string | undefined) {
  return updateDoc(doc(db, path), new FieldPath('reactions', user.uid), mine === emoji ? deleteField() : { emoji, name: profile.name })
}

/** מה שמוצג מתחת להודעה: כל אימוג'י פעם אחת, מהנפוץ, וכמה הגיבו בסך הכול */
export function summarize(reactions: Reactions | undefined) {
  const counts = new Map<string, number>()
  const all = Object.values(reactions ?? {})
  for (const { emoji } of all) counts.set(emoji, (counts.get(emoji) ?? 0) + 1)
  return { emojis: [...counts].sort((a, b) => b[1] - a[1]).map(([emoji]) => emoji), total: all.length }
}

/** מוחק את התגובות שלי מהצ'אט הכיתתי. לפני יציאה מהכיתה, כי אחריה אין גישה */
export async function deleteMyReactions(roomPath: string, uid: string) {
  const found = await getDocs(query(collection(db, roomPath), where(new FieldPath('reactions', uid, 'emoji'), '>', '')))
  await Promise.all(found.docs.map((m) => updateDoc(m.ref, new FieldPath('reactions', uid), deleteField())))
}
