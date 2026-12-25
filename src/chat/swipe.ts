/** החלקה של הודעה אל אמצע המסך, שפותחת תגובה. כאן רק החישובים, והמסך ב־useSwipe.ts */

/** כמה האצבע צריכה לזוז כדי שהתגובה תיפתח */
export const THRESHOLD = 64
/** ליד הקצה הדפדפן מחזיר למסך הקודם, ולכן שם לא מתחילים */
export const EDGE = 24
const FARTHEST = 92

/** ההודעה נמשכת כמו קפיץ: ככל שמתרחקים היא זזה פחות */
export const stretch = (pulled: number) => (pulled <= 0 ? 0 : FARTHEST * (1 - Math.exp(-pulled / FARTHEST)))

/** מה התחילו לעשות. null: עוד מוקדם לדעת. inward הוא הכיוון של אמצע המסך: 1 ימינה, 1- שמאלה */
export function intent(dx: number, dy: number, inward: 1 | -1): 'swipe' | 'other' | null {
  if (Math.hypot(dx, dy) < 10) return null
  return dx * inward > Math.abs(dy) * 1.5 ? 'swipe' : 'other'
}

export const mayStart = (x: number, width: number) => x > EDGE && x < width - EDGE
