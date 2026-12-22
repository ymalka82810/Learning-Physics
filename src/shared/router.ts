import { useSyncExternalStore } from 'react'

/** ניווט לפי מה שאחרי # בכתובת, כדי שהאתר יעבוד באירוח סטטי בלי הגדרות שרת. */
export function useRoute(): string[] {
  const hash = useSyncExternalStore(
    (notify) => {
      window.addEventListener('hashchange', notify)
      return () => window.removeEventListener('hashchange', notify)
    },
    () => window.location.hash,
  )
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
}

export function go(path: string) {
  window.location.hash = `#/${path}`
}

/** מסך חדש נפתח מלמעלה. בחזרה אחורה הדפדפן מחזיר לבד למקום שבו היו, ולכן מסמנים כל מסך שכבר ביקרו בו. */
export function startAtTop() {
  const visited = () => window.history.replaceState({ visited: true }, '')
  if (!window.history.state) visited()
  window.addEventListener('hashchange', () => {
    if (window.history.state) return
    visited()
    window.scrollTo(0, 0)
  })
}
