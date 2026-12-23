import { MAX_FILE, type ChatFile } from './files'

/** שלוש דקות. הכללים ב־firestore.rules מאפשרים מעט יותר */
export const MAX_SECONDS = 180

/** mp4 ראשון, כי הוא מתנגן גם באייפונים ישנים */
const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/mp4']

export interface Recording {
  file: ChatFile
  seconds: number
}
export interface Recorder {
  /** מסיים ומחזיר את ההקלטה. null אם היא ריקה או גדולה מדי */
  stop: () => Promise<Recording | null>
  cancel: () => void
}

export const canRecord = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

/** onFull נקרא כשההקלטה מתקרבת לגודל המרבי, גם אם הזמן עוד לא נגמר */
export async function startRecording(onFull: () => void): Promise<Recorder> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } })
  const release = () => stream.getTracks().forEach((t) => t.stop())
  try {
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t))
    // 32 קילוביט בשנייה מספיקים לדיבור, ושלוש דקות נכנסות במסמך אחד
    const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32_000 })
    const parts: Blob[] = []
    let bytes = 0
    recorder.ondataavailable = (e) => {
      parts.push(e.data)
      bytes += e.data.size
      if (bytes > MAX_FILE * 0.93 && recorder.state === 'recording') onFull()
    }
    const began = performance.now()
    let ended = 0
    const finished = new Promise<void>((done) => {
      recorder.onstop = () => {
        ended = performance.now()
        release()
        done()
      }
    })
    recorder.start(1000)
    const end = () => recorder.state !== 'inactive' && recorder.stop()
    return {
      cancel: end,
      stop: async () => {
        end()
        await finished
        const data = new Uint8Array(await new Blob(parts).arrayBuffer())
        if (data.length === 0 || data.length > MAX_FILE) return null
        const type = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0]!
        const seconds = Math.min(200, Math.max(1, Math.round((ended - began) / 1000)))
        return { file: { type, data }, seconds }
      },
    }
  } catch (e) {
    release()
    throw e
  }
}
