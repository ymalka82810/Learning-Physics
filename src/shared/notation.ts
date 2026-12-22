import { useState } from 'react'
import { inNotation, NOTATION, QUANTITIES, type Notation, type Quantity } from '../questions/notation'

/** נשמר במכשיר, כמו צבעי האתר. */
const KEY = 'notation'

function load(): Notation {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Notation>
  return Object.fromEntries(
    QUANTITIES.map((q) => {
      const options: readonly string[] = NOTATION[q].options
      return [q, options.find((o) => o === saved[q]) ?? options[0]]
    }),
  ) as Notation
}

// נטען בשימוש הראשון, כי הבדיקות מייבאות את הקובץ בלי דפדפן
let chosen: Notation | undefined
const current = () => (chosen ??= load())

/** הנוסחה בסימונים שהמשתמש בחר */
export const written = (math: string) => inNotation(math, current())

export function useNotation(): [Notation, (quantity: Quantity, sign: string) => void] {
  const [notation, setNotation] = useState(current)
  return [
    notation,
    (quantity, sign) => {
      chosen = { ...current(), [quantity]: sign }
      localStorage.setItem(KEY, JSON.stringify(chosen))
      setNotation(chosen)
    },
  ]
}
