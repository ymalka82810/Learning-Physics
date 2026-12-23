import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { direction, slideOut, slideIn } from './slide'
import './transitions.css'

/** ניווט לפי מה שאחרי # בכתובת, כדי שהאתר יעבוד באירוח סטטי בלי הגדרות שרת. */
const screens = new Set<() => void>()
let shown = window.location.hash

export function useRoute(): string[] {
  const hash = useSyncExternalStore(
    (notify) => {
      screens.add(notify)
      return () => screens.delete(notify)
    },
    () => shown,
  )
  return hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
}

export function go(path: string) {
  window.location.hash = `#/${path}`
}

/** נשלח אחרי שהמסך החדש מוצג והגלילה שלו נקבעה */
export const SHOWN = 'screen'

/**
 * מחליף מסך בהחלקה: הישן יוצא מצד אחד והחדש נכנס מהצד השני. הכיוון נקבע ב־slide.ts.
 * מסך חדש נפתח מלמעלה, ובחזרה אחורה חוזרים למקום שבו היו. הדפדפן היה עושה את זה לפני
 * שהמסך הקודם חזר, ולכן זוכרים כאן את הגלילה של כל מסך.
 */
export function startRouter() {
  const positions = new Map<string, number>()
  window.history.scrollRestoration = 'manual'
  const mark = () => {
    const id = Math.random().toString(36).slice(2)
    window.history.replaceState({ id }, '')
    return id
  }
  let current = (window.history.state as { id?: string } | null)?.id ?? mark()
  // בגרירה אחורה מקצה המסך הדפדפן כבר החליק את המסך בעצמו
  let slid = false
  window.addEventListener('popstate', (e) => {
    slid = e.hasUAVisualTransition === true
  })
  /** עולה בכל מעבר, כדי שמעבר שנקטע באמצע לא יחליף מסך פעמיים */
  let turn = 0
  window.addEventListener('hashchange', () => {
    positions.set(current, window.scrollY)
    const known = (window.history.state as { id?: string } | null)?.id
    const way = direction(shown, window.location.hash, known !== undefined)
    current = known ?? mark()
    const to = positions.get(current) ?? 0
    const show = () => {
      shown = window.location.hash
      // מיד, כדי שהדפדפן יצלם את המסך החדש ולא את הישן
      flushSync(() => screens.forEach((notify) => notify()))
      window.scrollTo(0, to)
      window.dispatchEvent(new Event(SHOWN))
    }
    const mine = ++turn
    if (slid) {
      slid = false
      return show()
    }
    if (document.startViewTransition) {
      document.documentElement.dataset.nav = way
      // לחיצה מהירה על מסך נוסף מדלגת על ההחלקה הקודמת, וזה תקין
      document.startViewTransition(show).ready.catch(() => {})
      return
    }
    // דפדפן ישן: המסך יוצא, מתחלף, והחדש נכנס
    void slideOut(way).then(() => {
      if (mine !== turn) return
      show()
      slideIn(way)
    })
  })
}
