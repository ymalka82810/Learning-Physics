import { useSyncExternalStore } from 'react'

/** איזה אתר מוצג: של מנהל האתר, של מורה או של תלמיד */
export type View = 'site' | 'teacher' | 'student'

/**
 * מה שמנהל האתר בוחר בהגדרות: הניהול, החשבון שלו כמו כל משתמש, או מורה ותלמיד בכיתה לדוגמה.
 * הבחירה נשמרת במכשיר, כמו צבעי האתר.
 */
export type Choice = 'site' | 'own' | 'teacher' | 'student'

const KEY = 'site-view'
const listeners = new Set<() => void>()

const read = (): Choice => {
  const saved = localStorage.getItem(KEY)
  return saved === 'own' || saved === 'teacher' || saved === 'student' ? saved : 'site'
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useChoice = () => useSyncExternalStore(subscribe, read)

export function chooseView(choice: Choice) {
  localStorage.setItem(KEY, choice)
  for (const listener of listeners) listener()
}

/**
 * מה מוצג. הבחירה עובדת רק אצל מנהל האתר, גם אם היא שמורה במכשיר של מישהו אחר.
 * teaches: מלמד כיתה באמת. demo: מורה או תלמיד בכיתה לדוגמה.
 */
export function viewOf(owner: boolean, teaches: boolean, choice: Choice): { view: View; demo: boolean } {
  if (owner && choice === 'site') return { view: 'site', demo: false }
  if (owner && choice !== 'own') return { view: choice as View, demo: true }
  return { view: teaches ? 'teacher' : 'student', demo: false }
}
