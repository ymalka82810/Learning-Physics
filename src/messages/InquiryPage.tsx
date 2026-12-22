import { useEffect, useState, type FormEvent } from 'react'
import { useSession } from '../account/session'
import { formatNumber } from '../questions/engine'
import { Loading } from '../nerdy/Loading'
import { errorText } from '../shared/errors'
import type { Inquiry, InquiryStatus, Time } from '../shared/types'
import { markSeen, sendReply, setStatus, STATUS_NAMES, TYPE_NAMES, useReplies } from './inquiries'

const when = (t: Time) => t?.toDate().toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' }) ?? 'עכשיו'

/** אותו מסך לתלמיד ולמנהל. למנהל יש גם שינוי מצב, והתשובה שלו מסומנת כתשובת מנהל. */
export function InquiryPage({ inquiry, loading, admin }: { inquiry?: Inquiry; loading: boolean; admin?: boolean }) {
  if (!inquiry) return loading ? <Loading /> : <p className="muted">הפנייה לא נמצאה.</p>
  return <Conversation inquiry={inquiry} admin={admin} />
}

function Conversation({ inquiry, admin }: { inquiry: Inquiry; admin?: boolean }) {
  const session = useSession()
  const replies = useReplies(inquiry.id)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!admin && !inquiry.ownerSeen) markSeen(inquiry.id).catch(console.error)
  }, [admin, inquiry.id, inquiry.ownerSeen])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    setBusy(true)
    setError(null)
    try {
      await sendReply(session, inquiry, text, !!admin)
      setText('')
    } catch (e) {
      setError(errorText(e))
    }
    setBusy(false)
  }

  const q = inquiry.question
  return (
    <>
      <p className="crumb">
        <a href={admin ? '#/admin' : '#/me/messages'}>{admin ? 'כל הפניות' : 'כל ההודעות'}</a>
      </p>
      <h2>{TYPE_NAMES[inquiry.type]}</h2>
      {admin ? (
        <label className="inline">
          מצב
          <select
            value={inquiry.status}
            onChange={(e) =>
              setStatus(inquiry.id, e.target.value as InquiryStatus).catch((err) => setError(errorText(err)))
            }
          >
            {Object.entries(STATUS_NAMES).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>
          <span className="tag" data-status={inquiry.status}>
            {STATUS_NAMES[inquiry.status]}
          </span>
        </p>
      )}
      <div className="bubble">
        <small>
          {inquiry.name}, {when(inquiry.createdAt)}
        </small>
        <p>{inquiry.text}</p>
      </div>
      {q && (
        <div className="card">
          <strong>השאלה שצורפה</strong>
          <p>{q.text}</p>
          <p>
            התשובה במערכת: {formatNumber(q.expected)}. התשובה שנכתבה:{' '}
            {q.given === null ? 'לא נכתבה' : formatNumber(q.given)}.
          </p>
          {admin && (
            <small dir="ltr">
              {q.templateId} #{q.seed}
            </small>
          )}
        </div>
      )}
      {admin && inquiry.device && (
        <p className="muted" dir="ltr">
          {inquiry.device}
        </p>
      )}
      {replies.map((r) => (
        <div key={r.id} className={r.fromAdmin ? 'bubble admin' : 'bubble'}>
          <small>
            {r.name}
            {r.fromAdmin && ' (מנהל)'}, {when(r.at)}
          </small>
          <p>{r.text}</p>
        </div>
      ))}
      <form className="card" onSubmit={submit}>
        <label>
          {admin ? 'תשובה לתלמיד' : 'להוסיף הודעה'}
          <textarea rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        {error && <p className="feedback wrong">{error}</p>}
        <button className="button primary" disabled={busy || !text.trim()}>
          שליחה
        </button>
      </form>
    </>
  )
}
