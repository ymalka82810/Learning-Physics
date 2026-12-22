import { clean, G } from './dynamics'

/** נפילה ממנוחה: כמה מטרים עוברים בזמן נתון */
export const fallDistance = (time: number) => clean((G * time * time) / 2)

/** כמה זמן נמשכת נפילה ממנוחה מגובה נתון. גם גוף שנזרק אופקית נופל באותו זמן */
export const fallTime = (height: number) => clean(Math.sqrt((2 * height) / G))

/** המהירות בסוף נפילה ממנוחה */
export const fallSpeed = (height: number) => Math.sqrt(2 * G * height)

/** הגובה הגדול ביותר בזריקה ישר למעלה, מעל נקודת הזריקה */
export const throwHeight = (speed: number) => speed ** 2 / (2 * G)

/** הגובה מעל נקודת הזריקה, זמן נתון אחרי זריקה ישר למעלה */
export const heightAfter = (speed: number, time: number) => speed * time - fallDistance(time)

/** זריקה אופקית: כמה רחוק מתחת לנקודת הזריקה הגוף פוגע בקרקע */
export const throwRange = (speed: number, height: number) => speed * fallTime(height)

/** זריקה אופקית: גודל המהירות בפגיעה בקרקע */
export const landingSpeed = (speed: number, height: number) => Math.hypot(speed, fallSpeed(height))
