import { useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { useSession } from '../account/session'
import { errorText } from '../shared/errors'
import { editMessage, previewText, send, type ChatPlace, type Draft, type Message } from './chat'
import { shrinkImage } from './files'
import { Icon } from './Icon'
import { MentionList } from './MentionList'
import { insert, stillThere, typing, type Candidate, type Mentions } from './mentions'
import { canRecord, MAX_SECONDS, startRecording, type Recorder } from './recorder'
import { showSeconds } from './text'

type Picked = Awaited<ReturnType<typeof shrinkImage>> & { url: string }

/** מה עושים להודעה קיימת: מגיבים עליה, או עורכים אותה */
export type About = { to: 'reply' | 'edit'; message: Message }

/** שורת הכתיבה: טקסט, תמונה, הקלטה, ולמורה גם סקר. */
export function Composer(props: { place: ChatPlace; teacher: boolean; polls: boolean; studentName: string; ready: boolean; about: About | null; onAboutDone: () => void; onSent: () => void }) {
  const { place, teacher, polls, studentName, ready, about, onAboutDone, onSent } = props
  const editing = about?.to === 'edit' ? about.message : null
  const session = useSession()
  const [text, setText] = useState('')
  const [picked, setPicked] = useState<Picked | null>(null)
  const [preparing, setPreparing] = useState(false)
  const [recording, setRecording] = useState(false)
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const files = useRef<HTMLInputElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)
  const written = useRef(text)
  written.current = text
  // תיוג, רק בצ'אט הכיתתי: איפה הסמן, את מי כבר בחרו, ומה ברשימה הפתוחה
  const [caret, setCaret] = useState(0)
  const chosen = useRef<Mentions>({})
  const shown = useRef<Candidate[]>([])
  const [closed, setClosed] = useState<number | null>(null)
  const tag = !place.uid && !editing ? typing(text, caret) : null
  const listed = tag !== null && tag.from !== closed
  if (!listed) shown.current = []

  function mention(who: Candidate) {
    if (!tag) return
    const next = insert(text, tag.from, caret, who.name)
    chosen.current[who.id] = who.name
    // הבחירה סוגרת את הרשימה, גם כשמה שנכתב אחריה עדיין נראה כמו חיפוש
    setClosed(tag.from)
    setText(next.text)
    setCaret(next.caret)
    requestAnimationFrame(() => field.current?.setSelectionRange(next.caret, next.caret))
  }

  // בעריכה השדה מתמלא בהודעה, ומה שהתחילו לכתוב לפני כן חוזר בסוף
  useLayoutEffect(() => {
    if (!editing) return
    const before = written.current
    setText(editing.text)
    return () => setText(before)
  }, [editing?.id])
  useEffect(() => {
    if (about) field.current?.focus()
  }, [about])

  /** ההודעה מופיעה מיד. אם השליחה נכשלה, undo מחזיר את מה שנכתב. */
  function post(draft: Draft, undo?: () => void) {
    setError(null)
    const mentions = draft.kind === 'text' || draft.kind === 'image' ? stillThere(chosen.current, draft.text) : undefined
    send(session, place, draft, studentName, about?.message.id, mentions).catch((e: unknown) => {
      setError(`ההודעה לא נשלחה. ${errorText(e) ?? ''}`)
      undo?.()
    })
    onAboutDone()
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
    if (editing) {
      if (!text.trim()) return
      setError(null)
      if (text.trim() !== editing.text)
        editMessage(place, editing.id, text).catch((e: { code?: string }) => setError(e.code === 'permission-denied' ? 'השינוי לא נשמר, כי עבר הזמן לערוך את ההודעה.' : `השינוי לא נשמר. ${errorText(e) ?? ''}`))
      return onAboutDone()
    }
    const written = text
    if (picked) post({ kind: 'image', text: written, file: picked.file, size: picked.size }, () => (setText(written), setPicked({ ...picked, url: URL.createObjectURL(new Blob([picked.file.data as BlobPart])) })))
    else if (written.trim()) post({ kind: 'text', text: written }, () => setText((now) => now || written))
    else return
    setText('')
    setPicked(null)
    setClosed(null)
  }

  function key(e: KeyboardEvent) {
    if (listed && shown.current.length > 0) {
      if (e.key === 'Escape') return (e.stopPropagation(), setClosed(tag.from))
      if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && window.matchMedia('(pointer: fine)').matches) return (e.preventDefault(), mention(shown.current[0]!))
    }
    // במחשב Enter שולח ו־Shift+Enter יורד שורה. בטלפון Enter תמיד יורד שורה
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia('(pointer: fine)').matches) return
    e.preventDefault()
    if (ready && !preparing) submit()
  }

  function paste(e: ClipboardEvent) {
    const image = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
    if (!image || editing) return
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

  const full = text.trim() !== '' || (picked !== null && !editing)
  const keepKeyboard = (e: MouseEvent) => e.preventDefault()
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
      {about && (
        <div className="composer-about">
          <Icon name={about.to} />
          <span>
            <strong>{editing ? 'עורכים את ההודעה' : about.message.uid === session.user.uid ? 'תגובה להודעה שלכם' : `תגובה ל${/^[א-ת]/.test(about.message.name) ? '' : '־'}${about.message.name}`}</strong>
            <small dir="auto">{previewText(about.message)}</small>
          </span>
          <button type="button" aria-label={editing ? 'ביטול העריכה' : 'ביטול התגובה'} onClick={onAboutDone}>
            <Icon name="close" />
          </button>
        </div>
      )}
      {(picked || preparing) && !editing && (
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
      {listed && <MentionList classId={place.classId} me={session.user.uid} asTeacher={teacher} query={tag.query} onPick={mention} onShown={(list) => (shown.current = list)} />}
      <form onSubmit={submit}>
        <div className="composer-field">
          <textarea
            ref={field}
            rows={1}
            maxLength={2000}
            dir="auto"
            aria-label="הודעה"
            placeholder={picked && !editing ? 'להוסיף כמה מילים' : 'הודעה'}
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setCaret(e.target.selectionStart)
              // @ חדש פותח את הרשימה שוב
              if (typing(e.target.value, e.target.selectionStart)?.from !== closed) setClosed(null)
            }}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
            onKeyDown={key}
            onPaste={paste}
          />
          {polls && !picked && !editing && (
            <button type="button" aria-label="סקר חדש" aria-expanded={asking} onClick={() => setAsking(!asking)}>
              <Icon name="poll" />
            </button>
          )}
          {!editing && (
            <button type="button" aria-label="צילום מסך או תמונה" disabled={preparing} onClick={() => files.current?.click()}>
              <Icon name="picture" />
            </button>
          )}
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
        {/* הלחיצה על שליחה לא לוקחת את הסמן מהשדה, ולכן המקלדת נשארת פתוחה */}
        {full || editing || !canRecord() ? (
          <button className="composer-main" aria-label={editing ? 'שמירת השינוי' : 'שליחה'} disabled={!full || !ready || preparing} onMouseDown={keepKeyboard}>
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
