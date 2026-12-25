import { useSyncExternalStore } from 'react'

/* האם סרטון מוצג עכשיו. חלונות כמו החגיגה מחכים שיסתיים, כדי לא לכסות אותו */

let open = 0
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listen) => listen())

export function filming() {
  open++
  tell()
  return () => {
    open--
    tell()
  }
}

export const useFilming = () =>
  useSyncExternalStore(
    (listen) => {
      listeners.add(listen)
      return () => listeners.delete(listen)
    },
    () => open > 0,
    () => false,
  )
