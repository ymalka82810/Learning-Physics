import { useSyncExternalStore } from 'react'

/*
 * מיקוד: האתר ממלא את כל המסך. הדפדפן מרשה את זה רק אחרי לחיצה, ולכן צריך להציע.
 * באייפון הדפדפן לא מאפשר מסך מלא לאתרים, ושם לא מציעים.
 */
export const canFocus = document.fullscreenEnabled === true

export const isFocused = () => document.fullscreenElement !== null

/** מסמן את הדף, כדי שהעיצוב יפנה את הרצועה שבגובה המצלמה ומקום לכפתור המסך המלא. */
export function startFocus() {
  document.documentElement.toggleAttribute('data-can-focus', canFocus)
  document.addEventListener('fullscreenchange', () => {
    document.documentElement.toggleAttribute('data-focus', isFocused())
  })
}

export const enterFocus = () => document.documentElement.requestFullscreen({ navigationUI: 'hide' })
export const leaveFocus = () => document.exitFullscreen()

function subscribe(changed: () => void) {
  document.addEventListener('fullscreenchange', changed)
  return () => document.removeEventListener('fullscreenchange', changed)
}
export const useFocused = () => useSyncExternalStore(subscribe, isFocused)
