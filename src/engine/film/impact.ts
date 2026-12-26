/* עוצמת התנגשות, בין 0 ל־1, לפי המהירות שבה שני גופים מתקרבים ברגע הפגיעה (מטר לשנייה) */

export const strength = (speed: number) => Math.min(1, Math.max(0, (speed - 2) / 30))
/** עד כאן הפגיעה קלה */
export const LIGHT = 0.25
/** ומכאן היא חזקה */
export const HEAVY = 0.65
