import { collection, doc, onSnapshot, type DocumentSnapshot } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import type { ClassInfo } from '../admin/data'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'
import type { Role } from '../shared/types'

/*
 * למורה יש כיתה אחת בכל רגע, זו שכתובה בראש המסך. כל המסכים שלו שייכים אליה,
 * ומחליפים אותה רק בניהול. הבחירה נשמרת במכשיר.
 */
const KEY = 'teacher-class'
const listeners = new Set<() => void>()
const read = () => localStorage.getItem(KEY)

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

export const useChosenClass = () => useSyncExternalStore(subscribe, read)

export function chooseClass(id: string) {
  if (read() === id) return
  localStorage.setItem(KEY, id)
  for (const listener of listeners) listener()
}

export interface TeacherClasses {
  /** מהוותיקה לחדשה, בלי קודי ההזמנה. null עד שהן נטענות, וגם אצל מי שאינו מורה */
  classes: ClassInfo[] | null
  /** הכיתה שעובדים איתה */
  info: ClassInfo | undefined
  error: string | null
}

export const TeacherContext = createContext<TeacherClasses>({ classes: null, info: undefined, error: null })
export const useTeacher = () => useContext(TeacherContext)

const toClasses = (docs: DocumentSnapshot[]): ClassInfo[] =>
  docs
    .filter((d) => d.exists())
    .map((d) => ({ id: d.id, data: d.data({ serverTimestamps: 'estimate' })! }))
    .sort((a, b) => (a.data.createdAt?.toMillis() ?? Infinity) - (b.data.createdAt?.toMillis() ?? Infinity))
    .map((c) => ({ id: c.id, name: c.data.name as string, codes: [] }))

/** הכיתות שמנהלים, מתעדכנות בזמן אמת. wanted היא הכיתה שבכתובת, והיא קודמת לבחירה השמורה */
export function useTeacherClasses(role: Role | null, wanted: string | undefined): TeacherClasses {
  const [classes, setClasses] = useState<ClassInfo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const chosen = useChosenClass()
  const key = role ? (role.role === 'head' ? 'head' : role.classIds.join()) : ''
  useEffect(() => {
    setClasses(null)
    setError(null)
    if (!role) return
    const fail = (e: unknown) => setError(errorText(e))
    if (role.role === 'head') return onSnapshot(collection(db, 'classes'), (s) => setClasses(toClasses(s.docs)), fail)
    const found = new Map<string, DocumentSnapshot>()
    const stops = role.classIds.map((id) =>
      onSnapshot(
        doc(db, 'classes', id),
        (s) => {
          found.set(id, s)
          if (found.size === role.classIds.length) setClasses(toClasses([...found.values()]))
        },
        fail,
      ),
    )
    return () => stops.forEach((stop) => stop())
  }, [key])
  const shown = role ? classes : null
  const fromRoute = shown?.find((c) => c.id === wanted)
  const info = fromRoute ?? shown?.find((c) => c.id === chosen) ?? shown?.[0]
  useEffect(() => {
    if (fromRoute) chooseClass(fromRoute.id)
  }, [fromRoute?.id])
  return { classes: shown, info, error }
}
