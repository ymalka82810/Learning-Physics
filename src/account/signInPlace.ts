/**
 * איפה אפשר להיכנס עם גוגל בלי להיתקע.
 * דף הכניסה של Firebase נופל (״missing initial state״) כשהוא נטען מדומיין אחר מהאתר, או בתוך דפדפן של אפליקציה.
 * לכן בכתובת הנוכחית authDomain (ב־shared/firebase.ts) הוא הדומיין של האתר, ונכנסים רק ממנה.
 */
export const HOME_HOST = 'f-equals-ma.web.app'

/** כתובות ישנות של אותו אתר. מי שלא מחובר בהן עובר לכתובת הנוכחית. */
const OLD_HOSTS = ['ymalka82810.github.io', 'f-equals-ma.firebaseapp.com']
export const isOldAddress = (host: string) => OLD_HOSTS.includes(host)
export const newAddress = (hash: string) => `https://${HOME_HOST}/${hash}`

/** דפדפן בתוך אפליקציה אחרת. גוגל לא מאפשרת להיכנס מתוכו. */
export function isInApp(agent: string, installed: boolean) {
  if (/FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|musical_ly|BytedanceWebview|LinkedInApp|Twitter/i.test(agent)) return true
  // WebView של אנדרואיד
  if (/Android.*; wv\)/.test(agent)) return true
  // באייפון לדפדפן אמיתי יש Safari/ בשם. גם לאתר שהותקן במסך הבית אין, ולכן הוא נבדק בנפרד
  return !installed && /iPhone|iPad|iPod/.test(agent) && !/Safari\//.test(agent)
}

/** באנדרואיד קישור כזה פותח את הדף בדפדפן הרגיל. באייפון אין דרך כזאת. */
export function openOutside(agent: string, url: string) {
  if (!/Android/.test(agent)) return null
  return `intent://${url.replace(/^https:\/\//, '')}#Intent;scheme=https;action=android.intent.action.VIEW;end`
}
