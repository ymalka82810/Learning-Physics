import { doc, getDoc, type Bytes } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { db } from '../shared/firebase'

/**
 * אחסון קבצים של Firebase דורש תוכנית בתשלום. לכן תמונות והקלטות מוקטנות במכשיר
 * ונשמרות במסד הנתונים עצמו, שבו מסמך מוגבל למגה אחד.
 */
export interface ChatFile {
  type: string
  data: Uint8Array
}

/** אותו גבול מופיע ב־firestore.rules */
export const MAX_FILE = 900_000
/** תמונה טובה לקריאה, ועדיין קטנה מספיק כדי שאלפים ייכנסו במסד החינמי */
const GOOD_IMAGE = 260_000

/** כתובות של קבצים שכבר נטענו. נשארות עד שסוגרים את האתר, כדי לא להוריד פעמיים */
const loaded = new Map<string, Promise<string>>()
const toUrl = ({ type, data }: ChatFile) => URL.createObjectURL(new Blob([data as BlobPart], { type }))

export const keepFile = (path: string, file: ChatFile) => void loaded.set(path, Promise.resolve(toUrl(file)))

function loadFile(path: string) {
  let url = loaded.get(path)
  if (!url) {
    url = getDoc(doc(db, path)).then((s) => {
      if (!s.exists()) throw new Error('הקובץ לא נמצא')
      const { type, data } = s.data() as { type: string; data: Bytes }
      return toUrl({ type, data: data.toUint8Array() })
    })
    loaded.set(path, url)
    // אחרי כישלון אפשר לנסות שוב
    url.catch(() => loaded.delete(path))
  }
  return url
}

/** on: מתי להוריד. מחזיר null עד שהקובץ מוכן, ו־failed אם אי אפשר להציג אותו. */
export function useFile(path: string, on: boolean) {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!on) return
    let active = true
    setFailed(false)
    loadFile(path).then(
      (u) => active && setUrl(u),
      () => active && setFailed(true),
    )
    return () => {
      active = false
    }
  }, [path, on])
  return { url, failed }
}

/** נדלק כשהאלמנט מתקרב למסך, ונשאר דלוק */
export function useNear<E extends Element>() {
  const ref = useRef<E>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    if (near || !ref.current) return
    const observer = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: '400px' })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [near])
  return [ref, near] as const
}

/** מקטין לצלע ארוכה של max לכל היותר, בלי להגדיל */
export function fit(width: number, height: number, max: number): [number, number] {
  const k = Math.min(1, max / Math.max(width, height))
  return [Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k))]
}

/** מקטין תמונה עד שהיא קטנה מספיק. קודם יורדת האיכות ורק אחר כך הגודל, כדי שטקסט בצילום מסך יישאר קריא. */
export async function shrinkImage(source: Blob): Promise<{ file: ChatFile; size: [number, number] }> {
  const picture = await createImageBitmap(source)
  const canvas = document.createElement('canvas')
  try {
    for (const max of [1600, 1280, 1000, 760]) {
      const size = fit(picture.width, picture.height, max)
      ;[canvas.width, canvas.height] = size
      const pen = canvas.getContext('2d')!
      // לתמונה שקופה אין רקע ב־JPEG, והיא הייתה יוצאת שחורה
      pen.fillStyle = '#fff'
      pen.fillRect(0, 0, ...size)
      pen.drawImage(picture, 0, 0, ...size)
      for (const quality of [0.82, 0.7, 0.55]) {
        const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality))
        if (blob && (blob.size <= GOOD_IMAGE || (max === 760 && quality === 0.55 && blob.size <= MAX_FILE)))
          return { file: { type: 'image/jpeg', data: new Uint8Array(await blob.arrayBuffer()) }, size }
      }
    }
  } finally {
    picture.close()
  }
  throw new Error('התמונה גדולה מדי')
}
