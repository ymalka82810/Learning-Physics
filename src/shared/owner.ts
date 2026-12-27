/**
 * מנהל האתר, לפי מזהה המשתמש שלו ב־Firebase. המזהה אינו סוד ואי אפשר להיכנס איתו.
 * אותו מזהה מופיע גם ב־firestore.rules, ושם נאכפת ההרשאה. בדיקה מוודאת ששניהם זהים.
 */
export const OWNER_UID = 'dsNEizPqjicg4XM1rO87buVsMOH3'

/** הכיתה לדוגמה, שבה מנהל האתר בודק את מצבי המורה והתלמיד. אין בה תלמידים אמיתיים */
export const DEMO_CLASS = 'demo'
/** מנהל האתר בכיתה לדוגמה: אותו שם ותמונה, וההישגים נפרדים מהחשבון שלו. אותה תחילית ב־firestore.rules */
export const DEMO_TEACHER = 'demo-teacher'
export const DEMO_STUDENT = 'demo-student'

/** כיתות שנפתחו לפני הרגע הזה נפתחו בלי בקשה, ואם אין להן מורה מנהל האתר יכול לקחת אותן. אותו מספר ב־firestore.rules */
export const OLD_CLASSES_UNTIL = 1798369200000
