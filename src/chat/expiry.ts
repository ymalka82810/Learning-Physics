/** כמה זמן תמונות והקלטות נשמרות. אותו מספר מופיע ב־firestore.rules */
export const KEEP_DAYS = 14

/** at חסר בהודעה שעוד בדרך */
export const isExpired = (kind: string, at: number | undefined, now = Date.now()) =>
  (kind === 'image' || kind === 'voice') && at !== undefined && now - at > KEEP_DAYS * 86_400_000

/**
 * כל כמה ימים מכשיר בודק מה למחוק בשיחה. בצ'אט הכיתתי המורה בודק כל יום, ותלמיד פעם בשבוע:
 * עם 60 תלמידים בדיקה יומית של כולם הייתה אוכלת חלק גדול ממכסת הקריאות.
 */
export const sweepEvery = ({ uid }: { uid?: string }, teacher: boolean) => (teacher || uid ? 1 : 7)

/** last הוא NaN כשהמכשיר עוד לא בדק */
export const isSweepDue = (last: number, today: number, every: number) => !(Math.round((today - last) / 86_400_000) < every)
