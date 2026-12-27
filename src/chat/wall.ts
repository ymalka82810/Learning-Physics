import { useState } from 'react'
import { goalKey } from '../../content/grove'

/** הרקע של צ׳אט הכיתה: ציורי הפיזיקה, או התפוחים שמקבלים ביעד השני במטע. תמיד אחד מהם, ולא שניהם יחד */
export type Wall = 'physics' | 'apples'

export const WALLS: readonly { id: Wall; name: string }[] = [
  { id: 'physics', name: 'פיזיקה' },
  { id: 'apples', name: 'תפוחים' },
]

/** הבחירה נשמרת במכשיר, כמו צבעי האתר */
const KEY = 'chat-wall'

export const hasApples = (awards?: Record<string, boolean>) => !!awards && goalKey(2) in awards

/** מי שזכה בתפוחים רואה אותם, עד שבוחר אחרת */
export const wallOf = (awards: Record<string, boolean> | undefined, saved: string | null): Wall =>
  hasApples(awards) && saved !== 'physics' ? 'apples' : 'physics'

export function useWall(awards: Record<string, boolean> | undefined): [Wall, (wall: Wall) => void] {
  const [saved, setSaved] = useState(() => localStorage.getItem(KEY))
  return [
    wallOf(awards, saved),
    (next) => {
      localStorage.setItem(KEY, next)
      setSaved(next)
    },
  ]
}
