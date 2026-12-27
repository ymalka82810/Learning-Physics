/**
 * מנהל האתר הראשי, לפי מזהה המשתמש שלו ב־Firebase. המזהה אינו סוד ואי אפשר להיכנס איתו.
 * אותו מזהה מופיע גם ב־firestore.rules, ושם נאכפת ההרשאה. בדיקה מוודאת ששניהם זהים.
 * מנהלי אתר נוספים נשמרים במסד הנתונים (siteAdmins), לפי כתובת דואר, ולא בקוד.
 */
export const OWNER_UID = 'dsNEizPqjicg4XM1rO87buVsMOH3'

/** הכיתה לדוגמה, שבה מנהל האתר בודק את מצבי המורה והתלמיד. אין בה תלמידים אמיתיים */
export const DEMO_CLASS = 'demo'
/**
 * מנהל אתר בכיתה לדוגמה: אותו שם ותמונה, וההישגים נפרדים מהחשבון שלו. הכיתה משותפת לכל מנהלי האתר,
 * ולכל אחד מורה ותלמיד משלו. אותה תחילית demo- ב־firestore.rules
 */
export function demoIds(uid: string) {
  const own = uid === OWNER_UID ? '' : `-${uid}`
  return { teacher: `demo-teacher${own}`, student: `demo-student${own}` }
}

/** כיתות שנפתחו לפני הרגע הזה נפתחו בלי בקשה, ואם אין להן מורה מנהל האתר יכול לקחת אותן. אותו מספר ב־firestore.rules */
export const OLD_CLASSES_UNTIL = 1798369200000
