import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useClassName } from '../account/classes'
import { useSessionState, type Session } from '../account/session'
import { chatRoute, send, type ChatPlace } from '../chat/chat'
import { errorText } from '../shared/errors'
import { MenuIcon } from '../practice/QuestionMenu'
import type { HelpQuestion } from './help'
import './help.css'

/** שולח קישור לשאלה הזאת לצ'אט הכיתה או למורה. רק לתלמיד שנמצא בכיתה. menu: בתפריט של השאלה */
export function HelpButton({ question, menu }: { question: HelpQuestion; menu?: boolean }) {
  const session = useSessionState()
  const [open, setOpen] = useState(false)
  if (session.status !== 'in' || session.role || !session.profile.classId) return null
  const button = (
    <button type="button" className="button small" onClick={() => setOpen(true)}>
      {menu ? (
        <>
          <MenuIcon name="help" />
          קישור עזרה
        </>
      ) : (
        'לא ברור? לשלוח קישור עזרה'
      )}
    </button>
  )
  return (
    <>
      {menu ? button : <div className="actions help-ask">{button}</div>}
      {/* מחוץ לתפריט, כדי שהעיצוב שלו לא יחול על החלון */}
      {open && createPortal(<SendHelp session={session} classId={session.profile.classId} question={question} onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}

function SendHelp({ session, classId, question, onClose }: { session: Session; classId: string; question: HelpQuestion; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const className = useClassName(classId)
  const [toTeacher, setToTeacher] = useState(false)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<ChatPlace | null>(null)
  useEffect(() => dialog.current?.showModal(), [])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    const place: ChatPlace = toTeacher ? { classId, uid: session.user.uid } : { classId }
    try {
      await send(session, place, { kind: 'question', text, question }, session.profile.name)
      setSent(place)
    } catch (e) {
      setError(`הקישור לא נשלח. ${errorText(e) ?? ''}`)
    }
    setBusy(false)
  }

  const close = () => dialog.current?.close()
  return (
    <dialog ref={dialog} className="warning help-send" aria-label="קישור עזרה" onClose={onClose}>
      {sent ? (
        <>
          <h2>הקישור נשלח</h2>
          <p role="status">{sent.uid ? 'הוא מחכה למורה בשיחה הפרטית שלכם.' : 'הוא מחכה בצ׳אט של הכיתה.'}</p>
          <div className="actions">
            <button type="button" className="button primary" onClick={close}>
              להמשיך בשאלה
            </button>
            <a className="button" href={`#/${chatRoute(sent)}`} onClick={close}>
              לצ'אט
            </a>
          </div>
        </>
      ) : (
        <form onSubmit={submit}>
          <h2>קישור עזרה</h2>
          <p>מי שיפתח את הקישור יראה בדיוק את השאלה הזאת, עם אותם מספרים. הוא נפתח רק בתוך הכיתה.</p>
          <fieldset>
            <legend>למי לשלוח?</legend>
            <label className="check">
              <input type="radio" name="help-to" checked={!toTeacher} onChange={() => setToTeacher(false)} />
              לצ'אט של הכיתה{className && ` (${className})`}
            </label>
            <label className="check">
              <input type="radio" name="help-to" checked={toTeacher} onChange={() => setToTeacher(true)} />
              למורה, בפרטי
            </label>
          </fieldset>
          <label>
            להוסיף כמה מילים (לא חובה)
            <textarea rows={2} maxLength={2000} dir="auto" placeholder="למשל: למה מחלקים כאן בזמן?" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          {error && (
            <p className="feedback wrong" role="alert">
              {error}
            </p>
          )}
          <div className="actions">
            <button className="button primary" disabled={busy}>
              {busy ? 'שולחים…' : 'לשלוח'}
            </button>
            <button type="button" className="button" disabled={busy} onClick={close}>
              ביטול
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}
