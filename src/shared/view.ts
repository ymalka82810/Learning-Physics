import { useSyncExternalStore } from 'react'
import type { Role } from './types'

/**
 * שלושת התפקידים באתר. מנהל האתר בוחר ביניהם בהגדרות: ״מורה״ ו״תלמיד״ אצלו הם לבדיקה,
 * כדי לראות את האתר כמוהם. הבחירה נשמרת במכשיר, כמו צבעי האתר.
 */
export type View = 'site' | 'teacher' | 'student'

const KEY = 'site-view'
const listeners = new Set<() => void>()

const read = (): View => {
  const saved = localStorage.getItem(KEY)
  return saved === 'teacher' || saved === 'student' ? saved : 'site'
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useChosenView = () => useSyncExternalStore(subscribe, read)

export function chooseView(view: View) {
  localStorage.setItem(KEY, view)
  for (const listener of listeners) listener()
}

/** איזה אתר מוצג. הבחירה עובדת רק אצל מנהל האתר, גם אם היא שמורה במכשיר של מישהו אחר. */
export function viewOf(actual: Role | null, chosen: View): View {
  if (actual?.role === 'head') return chosen
  return actual ? 'teacher' : 'student'
}
