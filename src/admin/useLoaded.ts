import { useCallback, useEffect, useState } from 'react'
import { errorText } from '../shared/errors'

/** טוען נתונים פעם אחת, עם אפשרות לרענן אחרי שינוי. */
export function useLoaded<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => {
    try {
      setData(await load())
      setError(null)
    } catch (e) {
      setError(errorText(e))
    }
    // load קבוע לכל אורך חיי המסך
  }, [])
  useEffect(() => void refresh(), [refresh])
  /** מריץ פעולה, מציג שגיאה אם נכשלה, ומרענן */
  async function run(action: () => Promise<void>) {
    try {
      await action()
      await refresh()
    } catch (e) {
      setError(errorText(e))
    }
  }
  return { data, error, run, refresh }
}
