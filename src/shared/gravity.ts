import { useState } from 'react'
import { G, G_OPTIONS, setG } from '../physics/dynamics'

/** הבחירה נשמרת במכשיר, כמו צבעי האתר. */
const KEY = 'gravity'

export function startGravity() {
  const saved = Number(localStorage.getItem(KEY))
  if (G_OPTIONS.some((g) => g === saved)) setG(saved)
}

export function useGravity(): [number, (g: number) => void] {
  const [g, set] = useState(G)
  return [
    g,
    (next) => {
      setG(next)
      localStorage.setItem(KEY, String(next))
      set(next)
    },
  ]
}
