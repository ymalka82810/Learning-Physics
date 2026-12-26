import { useEffect, useState } from 'react'

/** כמה זמן נמשך הסיבוב של גביע (art/render_awards.py: ‏60 תמונות, 24 בשנייה) */
export const SPIN_MS = 2600

const files = new Map<string, Promise<Blob>>()

/** הקובץ יורד פעם אחת, וכל פתיחה מנגנת אותו מההתחלה */
export function loadSpin(name: string) {
  let file = files.get(name)
  if (!file) {
    file = fetch(`awards/spin/${name}.webp`).then((r) => {
      if (!r.ok) throw new Error(`${r.status} ${r.url}`)
      return r.blob()
    })
    files.set(name, file)
    file.catch(() => files.delete(name))
  }
  return file
}

/** כתובת של אנימציית הסיבוב בזמן שהיא רצה, ו־null לפניה, אחריה, וכשמבקשים פחות תנועה */
export function useSpin(name: string | null) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!name || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let made: string | null = null
    let timer = 0
    let gone = false
    loadSpin(name)
      .then((blob) => {
        if (gone) return
        // כתובת חדשה בכל פעם, אחרת הדפדפן מציג את האנימציה כשהיא כבר בסופה
        made = URL.createObjectURL(blob)
        setUrl(made)
        timer = window.setTimeout(() => setUrl(null), SPIN_MS)
      })
      .catch(console.error)
    return () => {
      gone = true
      clearTimeout(timer)
      if (made) URL.revokeObjectURL(made)
      setUrl(null)
    }
  }, [name])
  return url
}
