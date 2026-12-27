import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { heldWarning, askToLeave } from './leaveGuard'
import { holdForImages } from './screenReady'
import { direction, slideOut, slideIn } from './slide'
import './transitions.css'

/** ניווט לפי מה שאחרי # בכתובת, כדי שהאתר יעבוד באירוח סטטי בלי הגדרות שרת. */
const screens = new Set<() => void>()

/** קישור שנחתך באמצע אות (%D7) לא ניתן לפענוח. משאירים אותו כמו שהוא, כדי שיופיע ״לא נמצא״ ולא מסך ריק */
function decode(part: string) {
  try {
    return decodeURIComponent(part)
  } catch {
    return part
  }
}

/** החלקים של הכתובת, אחרי הסולמית */
export const routeOf = (hash: string) => hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decode)

let shown = window.location.hash

export function useRoute(): string[] {
  const hash = useSyncExternalStore(
    (notify) => {
      screens.add(notify)
      return () => screens.delete(notify)
    },
    () => shown,
  )
  return routeOf(hash)
}

const pathOf = (hash: string) => hash.replace(/^#\/?/, '')

/**
 * לכפתור החזרה שבאתר. אם המסך הקודם הוא to, או ש־came מבקש לחזור לאן שהיינו, חוזרים אחורה בהיסטוריה,
 * כדי ש״אחורה״ של הטלפון לא יחזיר למסך שיצאו ממנו. מחזיר false כשצריך לפתוח את to כקישור רגיל.
 */
export function goBack(to: string, came?: boolean): boolean {
  const from = (window.history.state as { from?: string } | null)?.from
  if (from === undefined || (!came && from !== to)) return false
  window.history.back()
  return true
}

export function go(path: string) {
  window.location.hash = `#/${path}`
}

/** כמה זמן המסך הקודם נשאר בזמן שמחכים לתמונות, לפני שמחליקים למסך עם התפוח שקופץ */
const GRACE = 300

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
  /** n עולה לאורך ההיסטוריה, וממנו יודעים אם הגיעו בצעד אחורה או קדימה */
  type Entry = { id: string; n: number; from?: string }
  const entry = () => window.history.state as Partial<Entry> | null
  // from: המסך שממנו הגיעו, כדי שכפתור החזרה יחזור אליו באמת
  const mark = (n: number, from?: string) => {
    const id = Math.random().toString(36).slice(2)
    window.history.replaceState({ id, n, from }, '')
    return id
  }
  let depth = entry()?.n ?? 0
  let current = entry()?.id ?? mark(depth)
  /** כשעוצרים מעבר כדי להזהיר, חוזרים קודם לכתובת של המסך, ורק אז שואלים */
  let returned: (() => void) | null = null
  /** המעבר שאושר באזהרה, ולא נעצר שוב */
  let approved: { visited: boolean } | null = null
  // בגרירה אחורה מקצה המסך הדפדפן כבר החליק את המסך בעצמו
  let slid = false
  window.addEventListener('popstate', (e) => {
    slid = e.hasUAVisualTransition === true
  })
  /** עולה בכל מעבר, כדי שמעבר שנקטע באמצע לא יחליף מסך פעמיים */
  let turn = 0
  window.addEventListener('hashchange', (e) => {
    if (returned) {
      const ask = returned
      returned = null
      slid = false
      return ask()
    }
    const known = entry()?.id
    const n = entry()?.n ?? depth + 1
    const id = known ?? mark(n, pathOf(new URL(e.oldURL).hash))
    const visited = approved?.visited ?? known !== undefined
    const warning = approved ? null : heldWarning()
    approved = null
    if (warning && window.location.hash !== shown) {
      const step = n < depth ? -1 : 1
      returned = () =>
        askToLeave(warning, () => {
          approved = { visited }
          window.history.go(step)
        })
      window.history.go(-step)
      return
    }
    positions.set(current, window.scrollY)
    const way = direction(shown, window.location.hash, visited)
    current = id
    depth = n
    const to = positions.get(current) ?? 0
    const show = () => {
      shown = window.location.hash
      // מיד, כדי שהדפדפן יצלם את המסך החדש ולא את הישן
      flushSync(() => screens.forEach((notify) => notify()))
      window.scrollTo(0, to)
      window.dispatchEvent(new Event(SHOWN))
      return holdForImages(GRACE).painted
    }
    const mine = ++turn
    if (slid) {
      slid = false
      return void show()
    }
    if (document.startViewTransition) {
      document.documentElement.dataset.nav = way
      // המסך החדש הוא אחת הלשוניות שעל המסך
      const tabbed = [...document.querySelectorAll('.tabs a')].some((a) => a.getAttribute('href') === window.location.hash)
      document.documentElement.toggleAttribute('data-tabs', tabbed)
      // לחיצה מהירה על מסך נוסף מדלגת על ההחלקה הקודמת, וזה תקין
      document.startViewTransition(show).ready.catch(() => {})
      return
    }
    // דפדפן ישן: המסך יוצא, מתחלף, והחדש נכנס
    void slideOut(way).then(async () => {
      if (mine !== turn) return
      await show()
      if (mine === turn) slideIn(way)
    })
  })
}
