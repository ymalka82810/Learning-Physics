import { useEffect, useSyncExternalStore } from 'react'

/**
 * אזהרה לפני יציאה מאמצע תרגיל. המסך שיש בו מה להפסיד מצהיר עליה, והנתב (router.ts)
 * עוצר כל מעבר למסך אחר, גם ״אחורה״ של הטלפון, עד שמאשרים.
 */
export interface LeaveWarning {
  title: string
  /** מה יקרה אם יוצאים, פסקה לכל שורה */
  text: string[]
}

let held: LeaveWarning | null = null
export const heldWarning = () => held

/** רענון או סגירה של האתר: כאן הדפדפן מציג נוסח משלו */
const unload = (e: BeforeUnloadEvent) => e.preventDefault()

export function useLeaveWarning(warning: LeaveWarning | null) {
  const key = warning && JSON.stringify(warning)
  useEffect(() => {
    if (!key) return
    const mine = JSON.parse(key) as LeaveWarning
    held = mine
    window.addEventListener('beforeunload', unload)
    return () => {
      if (held !== mine) return
      held = null
      window.removeEventListener('beforeunload', unload)
    }
  }, [key])
}

export interface Asking {
  warning: LeaveWarning
  leave: () => void
}
let asking: Asking | null = null
const watchers = new Set<() => void>()

function show(next: Asking | null) {
  asking = next
  watchers.forEach((notify) => notify())
}
export const askToLeave = (warning: LeaveWarning, leave: () => void) => show({ warning, leave })
export const stopAsking = () => show(null)
export const useAsking = () =>
  useSyncExternalStore(
    (notify) => {
      watchers.add(notify)
      return () => void watchers.delete(notify)
    },
    () => asking,
  )
