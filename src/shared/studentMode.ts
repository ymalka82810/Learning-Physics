import { useSyncExternalStore } from 'react'
import { OWNER_UID } from './owner'
import type { Role } from './types'

/** מנהל האתר יכול לראות את האתר כמו תלמיד. הבחירה נשמרת במכשיר, כמו צבעי האתר. */
const KEY = 'student-mode'
const listeners = new Set<() => void>()

const read = () => localStorage.getItem(KEY) === '1'

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useStudentMode = () => useSyncExternalStore(subscribe, read)

export function setStudentMode(on: boolean) {
  if (on) localStorage.setItem(KEY, '1')
  else localStorage.removeItem(KEY)
  for (const listener of listeners) listener()
}

/** התפקיד שהמסכים מציגים. מצב תלמיד עובד רק אצל מנהל האתר, גם אם הבחירה שמורה במכשיר של מישהו אחר. */
export const shownRole = (uid: string, actual: Role | null, studentMode: boolean) => (uid === OWNER_UID && studentMode ? null : actual)
