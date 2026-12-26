/*
 * ההצעה להיכנס למיקוד רק מציגה אותו: פעמיים לכל היותר בכל מכשיר, ולא אחרי שכבר נכנסו.
 * מכאן והלאה יש הכפתור בפינה.
 */
const KEY = 'focus-offers'
const TIMES = 2

const shown = () => Number(localStorage.getItem(KEY)) || 0
export const shouldOfferFocus = () => shown() < TIMES
export const countOffer = () => localStorage.setItem(KEY, String(shown() + 1))
export const knowsFocus = () => localStorage.setItem(KEY, String(TIMES))
