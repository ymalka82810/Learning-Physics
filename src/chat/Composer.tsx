import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react'
import { useSession } from '../account/session'
import { errorText } from '../shared/errors'
import { send, type ChatPlace, type Draft } from './chat'
import { shrinkImage } from './files'
import { canRecord, MAX_SECONDS, startRecording, type Recorder } from './recorder'
import { showSeconds } from './text'

type Picked = Awaited<ReturnType<typeof shrinkImage>> & { url: string }

const ICONS = {
  send: 'M20 4L3 11l7 3 3 7zM20 4L10 14',
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6',
  picture: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5a1 1 0 1 0 .1 0',
  poll: 'M4 5h10M4 12h16M4 19h6M4 3v4M4 10v4M4 17v4',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5',
}
const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
)

/** שורת הכתיבה: טקסט, תמונה, הקלטה, ולמורה גם סקר. */
export function Composer(props: { place: ChatPlace; polls: boolean; studentName: string; ready: boolean; onSent: () => void }) {
  const { place, polls, studentName, ready, onSent } = props
  const session = useSession()
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<Picked | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [recording, setRecording] = useState(false)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const files = useRef<HTMLInputElement>(null)

  /** ההודעה מופיעה מיד. אם השליחה נכשלה, undo מחזיר את מה שנכתב. */
  function post(draft: Draft, undo?: () => void) {
    setError(null)
    send(session, place, draft, studentName).catch((e: unknown) => {
      setError(`ההודעה לא נשלחה. ${errorText(e) ?? ''}`)
      undo?.()
    })
    onSent()
  }

  async function pick(file: File | undefined) {
    if (!file) return
    setError(null)
    setPreparing(true)
    try {
      const small = await shrinkImage(file)
      setPicked({ ...small, url: URL.createObjectURL(file) })
    } catch (e) {
      console.error(e)
      setError('אי אפשר לפתוח את התמונה הזאת. נסו צילום מסך או תמונה רגילה.')
    }
    setPreparing(false)
  }

  useEffect(() => () => void (picked && URL.revokeObjectURL(picked.url)), [picked])

  function submit(event?: FormEvent) {
    event?.preventDefault()
    const written = text
    if (picked) post({ kind: 'image', text: written, file: picked.file, size: picked.size }, () => (setText(written), setPicked({ ...picked, url: URL.createObjectURL(new Blob([picked.file.data as BlobPart])) })))
    else if (written.trim()) post({ kind: 'text', text: written }, () => setText((now) => now || written))
    else return
    setText('')
    setPicked(null)
  }

  function key(e: KeyboardEvent) {
    // במחשב Enter שולח ו־Shift+Enter יורד שורה. בטלפון Enter תמיד יורד שורה
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia('(pointer: fine)').matches) return
    e.preventDefault()
    if (ready && !preparing) submit()
  }

  function paste(e: ClipboardEvent) {
    const image = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
    if (!image) return
    e.preventDefault()
    void pick(image)
  }

  if (recording)
    return (
      <div className="composer">
        <Recording
          onDone={(result) => {
            setRecording(false)
            if (result) post({ kind: 'voice', ...result })
          }}
          onError={(message) => {
            setRecording(false)
            setError(message)
          }}
        />
      </div>
    )

  const full = text.trim() !== '' || picked !== null
  return (
    <div className="composer">
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      {asking && (
        <PollForm
          onClose={() => setAsking(false)}
          onSend={(question, options) => {
            setAsking(false)
            post({ kind: 'poll', text: question, options })
          }}
        />
      )}
      {(picked || preparing) && (
        <div className="composer-picture">
          {picked ? <img src={picked.url} alt="התמונה שתישלח" /> : <span>מקטינים את התמונה…</span>}
          {picked && <small>תמונות והקלטות נמחקות אחרי שבועיים</small>}
          {picked && (
            <button type="button" className="button small" onClick={() => setPicked(null)}>
              בלי התמונה
            </button>
          )}
        </div>
      )}
      <form onSubmit={submit}>
        <div className="composer-field">
          <textarea
            rows={1}
            maxLength={2000}
            dir="auto"
            aria-label="הודעה"
            placeholder={picked ? 'להוסיף כמה מילים' : 'הודעה'}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={key}
            onPaste={paste}
          />
          {polls && !picked && (
            <button type="button" aria-label="סקר חדש" aria-expanded={asking} onClick={() => setAsking(!asking)}>
              <Icon name="poll" />
            </button>
          )}
          <button type="button" aria-label="צילום מסך או תמונה" disabled={preparing} onClick={() => files.current?.click()}>
            <Icon name="picture" />
          </button>
          <input
            ref={files}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              void pick(e.target.files?.[0])
              // כדי שאפשר יהיה לבחור שוב את אותה תמונה
              e.target.value = ''
            }}
          />
        </div>
        {full || !canRecord() ? (
          <button className="composer-main" aria-label="שליחה" disabled={!full || !ready || preparing}>
            <Icon name="send" />
          </button>
        ) : (
          <button type="button" className="composer-main" aria-label="הקלטה" disabled={!ready || preparing} onClick={() => setRecording(true)}>
            <Icon name="mic" />
          </button>
        )}
      </form>
    </div>
  )
}

/** מקליט מהרגע שהוא מוצג. פח מבטל, והכפתור הראשי שולח. */
function Recording({ onDone, onError }: { onDone: (result: Awaited<ReturnType<Recorder['stop']>>) => void; onError: (message: string) => void }) {
  const recorder = useRef<Recorder | null>(null)
  const [seconds, setSeconds] = useState<number | null>(null)
  const [full, setFull] = useState(false)
  const result = useRef<ReturnType<Recorder['stop']> | null>(null)

  /** עוצר, אבל שולח רק כשלוחצים */
  function finish() {
    result.current ??= recorder.current!.stop()
    setFull(true)
  }

  useEffect(() => {
    let active = true
    let timer = 0
    startRecording(() => active && finish()).then(
      (r) => {
        // אם ביטלו בזמן שהדפדפן ביקש אישור, סוגרים את המיקרופון
        if (!active) return r.cancel()
        recorder.current = r
        const began = performance.now()
        setSeconds(0)
        timer = window.setInterval(() => {
          if (result.current) return
          const passed = (performance.now() - began) / 1000
          setSeconds(Math.min(passed, MAX_SECONDS))
          if (passed >= MAX_SECONDS) finish()
        }, 250)
      },
      (e: unknown) => {
        if (!active) return
        const name = (e as Error).name
        console.error(e)
        onError(
          name === 'NotAllowedError'
            ? 'הדפדפן לא קיבל אישור למיקרופון. אפשר לאשר אותו בהגדרות האתר בדפדפן, ואז לנסות שוב.'
            : name === 'NotFoundError'
              ? 'לא נמצא מיקרופון במכשיר.'
              : 'ההקלטה לא התחילה. נסו שוב.',
        )
      },
    )
    return () => {
      active = false
      window.clearInterval(timer)
      recorder.current?.cancel()
    }
  }, [])

  async function sendIt() {
    result.current ??= recorder.current!.stop()
    const done = await result.current
    if (done) onDone(done)
    else onError('ההקלטה יצאה ריקה. נסו שוב.')
  }

  return (
    <div className="recording">
      <button type="button" className="composer-side delete-icon" aria-label="ביטול ההקלטה" onClick={() => onDone(null)}>
        <Icon name="trash" />
      </button>
      <span role="status">{seconds === null ? 'מחכים למיקרופון…' : full ? 'ההקלטה מוכנה, זה האורך המרבי' : 'מקליטים. נמחק אחרי שבועיים'}</span>
      {seconds !== null && (
        <b data-live={!full || undefined}>
          {showSeconds(seconds)}
        </b>
      )}
      <button type="button" className="composer-main" aria-label="שליחת ההקלטה" disabled={seconds === null} onClick={() => void sendIt()}>
        <Icon name="send" />
      </button>
    </div>
  )
}

const MAX_OPTIONS = 10

function PollForm({ onSend, onClose }: { onSend: (question: string, options: string[]) => void; onClose: () => void }) {
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const filled = options.filter((o) => o.trim())
  const ready = question.trim() !== '' && filled.length >= 2
  // שורה ריקה חדשה מופיעה לבד כשהאחרונה מתמלאת
  const change = (i: number, value: string) => {
    const next = options.map((o, k) => (k === i ? value : o))
    setOptions(next.at(-1)!.trim() && next.length < MAX_OPTIONS ? [...next, ''] : next)
  }
  return (
    <form
      className="poll-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) onSend(question, filled)
      }}
    >
      <label>
        השאלה
        <input maxLength={300} value={question} autoFocus onChange={(e) => setQuestion(e.target.value)} />
      </label>
      <div className="poll-options" role="group" aria-label="תשובות">
        {options.map((o, i) => (
          <input key={i} maxLength={90} aria-label={`תשובה ${i + 1}`} placeholder={`תשובה ${i + 1}`} value={o} onChange={(e) => change(i, e.target.value)} />
        ))}
      </div>
      <div className="actions">
        <button className="button primary" disabled={!ready}>
          לשלוח סקר
        </button>
        <button type="button" className="button" onClick={onClose}>
          ביטול
        </button>
      </div>
    </form>
  )
}
