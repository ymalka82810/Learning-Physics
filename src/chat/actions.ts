import { isMine, type Message } from './chat'

/** עד מתי אפשר לערוך ולמחוק הודעה שכתבתי, בדקות. אותם מספרים מופיעים ב־firestore.rules */
export const EDIT_MINUTES = 15
export const DELETE_MINUTES = 60
/** באתר הזמן נגמר קצת קודם, כדי שלא יוצג כפתור שהשרת כבר ידחה */
const MARGIN = 20_000

/** מה מותר לעשות עכשיו להודעה. closed: שיחה עם מי שכבר לא בכיתה, שאי אפשר לכתוב בה. */
export function actionsFor(m: Message, who: { uid: string; teacher: boolean; closed: boolean }, now = Date.now()) {
  const mine = isMine(m, who.uid, who.teacher) && !m.pending
  const within = (minutes: number) => m.at !== null && now - m.at.toMillis() < minutes * 60_000 - MARGIN
  return {
    reply: !who.closed && !m.pending,
    copy: m.kind !== 'voice' && m.text !== '',
    edit: mine && !who.closed && m.kind === 'text' && within(EDIT_MINUTES),
    // מורה מוחק כל הודעה בכיתה, בלי הגבלת זמן
    remove: who.teacher || (mine && within(DELETE_MINUTES)),
  }
}
