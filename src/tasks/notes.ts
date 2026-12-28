import { useEffect, useRef, useState } from 'react'
import { errorText } from '../shared/errors'

/** אותו גבול מופיע בשדה ההקלדה */
export const MAX_NOTE = 4000
const WAIT = 1500

/** ההסבר שהתלמיד כותב בכל סעיף, לפי מספר הסעיף. נשמר לבד, זמן קצר אחרי ההקלדה. בלי store לא נשמר כלום */
export function useNotes(saved: Record<string, string> | undefined, store?: (patch: Record<string, string>) => Promise<unknown>) {
  const [own, setOwn] = useState<Record<string, string>>({})
  const pending = useRef<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  async function flush() {
    const patch = pending.current
    if (!store || Object.keys(patch).length === 0) return
    pending.current = {}
    try {
      await store(patch)
      setError(null)
    } catch (e) {
      pending.current = { ...patch, ...pending.current }
      setError(`ההסבר לא נשמר. ${errorText(e) ?? ''}`)
      throw e
    }
  }
  const latest = useRef(flush)
  latest.current = flush
  const quiet = () => void latest.current().catch(() => {})
  useEffect(() => {
    const timer = setTimeout(quiet, WAIT)
    return () => clearTimeout(timer)
  }, [own])
  useEffect(() => quiet, [])
  return {
    of: (at: number) => own[at] ?? saved?.[at] ?? '',
    set(at: number, text: string) {
      pending.current[at] = text
      setOwn((old) => ({ ...old, [at]: text }))
    },
    flush,
    error,
  }
}
