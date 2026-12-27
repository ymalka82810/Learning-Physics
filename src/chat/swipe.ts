/** החלקה של הודעה לצד, ימינה או שמאלה, שפותחת תגובה. כאן רק החישובים, והמסך ב־useSwipe.ts */

/** כמה האצבע צריכה לזוז כדי שהתגובה תיפתח */
export const THRESHOLD = 64
/** ליד הקצה הדפדפן מחזיר למסך הקודם, ולכן שם לא מתחילים */
export const EDGE = 24
const FARTHEST = 92

/** ההודעה נמשכת כמו קפיץ: ככל שמתרחקים היא זזה פחות */
export const stretch = (pulled: number) => (pulled <= 0 ? 0 : FARTHEST * (1 - Math.exp(-pulled / FARTHEST)))

/** מה התחילו לעשות. null: עוד מוקדם לדעת */
export function intent(dx: number, dy: number): 'swipe' | 'other' | null {
  if (Math.hypot(dx, dy) < 10) return null
  return Math.abs(dx) > Math.abs(dy) * 1.5 ? 'swipe' : 'other'
}

export const mayStart = (x: number, width: number) => x > EDGE && x < width - EDGE
