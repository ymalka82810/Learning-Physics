import { useEffect, useMemo, useState } from 'react'
import type { Step as Line } from '../../questions/types'
import { framesOf, type Frame } from './presses'

/** תשובה שהאתר חישב, והפתרון שלה */
export interface Computed {
  key: string
  label: string
  how: Line[]
}
export interface Shot extends Frame {
  /** לאיזו תשובה החישוב שייך */
  label: string
}

/** המורה עוד מקליד, ולכן מחכים רגע לפני שמתחילים */
const SETTLE = 700
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * מריץ את החישובים של הסעיף בזה אחר זה. מה שכבר רץ לא רץ שוב כשמוסיפים עוד שאלה,
 * ומה שהמספרים שלו השתנו רץ מחדש.
 */
export function useRunning(on: boolean, answers: Computed[], pool: number[]) {
  const key = on ? JSON.stringify([answers.map((a) => [a.key, a.label, a.how]), pool]) : ''
  const groups = useMemo(() => (on ? answers.map((a) => ({ key: a.key, label: a.label, frames: framesOf(a.how, pool) })) : []), [key])
  const shots = useMemo(() => {
    const all = new Map<string, Shot>()
    for (const { label, frames } of groups) for (const frame of frames) if (!all.has(frame.id)) all.set(frame.id, { ...frame, label })
    return [...all.values()]
  }, [groups])

  const [done, setDone] = useState<ReadonlySet<string>>(new Set())
  const [settled, setSettled] = useState('')
  /** כמה מקשים נלחצו בחישוב שרץ עכשיו. אחרי האחרון נלחץ = */
  const [step, setStep] = useState({ id: '', pressed: 0 })

  useEffect(() => {
    if (!key) return
    if (calm()) setDone(new Set(shots.map((s) => s.id)))
    else setDone((was) => new Set(shots.filter((s) => was.has(s.id)).map((s) => s.id)))
    const timer = setTimeout(() => setSettled(key), SETTLE)
    return () => clearTimeout(timer)
  }, [key])

  const waiting = shots.find((s) => !done.has(s.id))
  const now = settled === key ? waiting : undefined
  const id = now?.id ?? ''
  useEffect(() => {
    if (!now) return
    const { length } = now.presses
    setStep({ id, pressed: 0 })
    const timers: ReturnType<typeof setTimeout>[] = []
    const after = (ms: number, run: () => void) => timers.push(setTimeout(run, ms))
    // תרגיל ארוך מוקלד מהר יותר, כדי שלא יחכו לו
    const gap = Math.min(150, Math.max(60, 2200 / Math.max(1, length)))
    const read = 650
    for (let i = 1; i <= length + 1; i++) after(read + i * gap, () => setStep({ id, pressed: i }))
    after(length ? read + (length + 1) * gap + 1100 : 1300, () => setDone((was) => new Set(was).add(id)))
    return () => timers.forEach(clearTimeout)
  }, [id])

  const shown = now ?? (waiting ? undefined : shots.at(-1))
  const pressed = !shown ? 0 : shown !== now ? shown.presses.length + 1 : step.id === id ? step.pressed : 0
  return {
    /** החישוב שעל המסך. אחרי הסוף נשאר האחרון */
    shown,
    pressed,
    running: !!waiting,
    any: shots.length > 0,
    /** האם מותר כבר להראות את התשובה הזאת */
    ready: (answer: string) => !on || (groups.find((g) => g.key === answer)?.frames.every((f) => done.has(f.id)) ?? true),
    again: () => setDone(new Set()),
    finish: () => setDone(new Set(shots.map((s) => s.id))),
  }
}
export type Running = ReturnType<typeof useRunning>
