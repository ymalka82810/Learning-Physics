import { useState, type FormEvent } from 'react'
import { loadClasses, loadPeople, type ClassInfo, type Student } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { Confirm } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import type { Inquiry, News } from '../shared/types'
import { sendPersonal } from './inquiries'
import { InquiryList } from './MessagesPage'
import { deleteNews, sendNews } from './news'
import { when } from './when'

/** ההודעות של מנהל: כתיבה לתלמיד או לכיתה, פניות שמחכות לו, ומה שכבר נשלח. */
export function AdminMessagesPage({ inbox, news }: { inbox: Inquiry[] | null; news: News[] }) {
  const { role } = useSession()
  const { data, error } = useLoaded(async () => {
    const [people, classes] = await Promise.all([loadPeople(role!), loadClasses(role!)])
    return { people, classes }
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!inbox || !data) return <Loading />
  const waiting = inbox.filter((i) => i.status !== 'answered')
  const rest = inbox.filter((i) => i.status === 'answered')
  return (
    <>
      <details>
        <summary className="button primary">הודעה חדשה</summary>
        <Compose people={data.people} classes={data.classes} />
      </details>
      <h2>מחכות לתשובה</h2>
      {waiting.length === 0 && <p className="muted">אין הודעות שמחכות.</p>}
      <InquiryList inquiries={waiting} admin />
      {rest.length > 0 && <h2>שיחות קודמות</h2>}
      <InquiryList inquiries={rest} admin />
      {news.length > 0 && <h2>נשלחו לכיתות</h2>}
      {news.map((n) => (
        <div key={n.id} className="card">
          <small>
            {data.classes.find((c) => c.id === n.classId)?.name ?? 'כיתה'}, {n.name}, {when(n.at)}
          </small>
          <p className="message">{n.text}</p>
          <Confirm label="מחיקה" className="button small quiet danger" title="למחוק את ההודעה?" action="כן, למחוק" onConfirm={() => deleteNews(n.id)}>
            <p>היא תיעלם אצל כל הכיתה.</p>
          </Confirm>
        </div>
      ))}
    </>
  )
}

function Compose({ people, classes }: { people: Student[]; classes: ClassInfo[] }) {
  const session = useSession()
  const [to, setTo] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(null)

  const groups = [
    ...classes.map((c) => ({ name: c.name, people: people.filter((p) => p.classId === c.id) })),
    { name: 'בלי כיתה', people: people.filter((p) => !classes.some((c) => c.id === p.classId)) },
  ].filter((g) => g.people.length > 0)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSent(null)
    if (!to) return setError('בחרו למי לשלוח.')
    if (!text.trim()) return setError('כתבו כמה מילים לפני השליחה.')
    setBusy(true)
    setError(null)
    try {
      const toClass = classes.find((c) => `class:${c.id}` === to)
      const person = people.find((p) => `person:${p.uid}` === to)
      if (toClass) await sendNews(session, toClass.id, text)
      else if (person) await sendPersonal(session, person, text)
      setSent(`נשלח אל ${toClass?.name ?? person?.name}.`)
      setText('')
    } catch (e) {
      setError(errorText(e))
    }
    setBusy(false)
  }

  return (
    <form className="card" onSubmit={submit}>
      <label>
        אל
        <select value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">בחירה…</option>
          {classes.length > 0 && (
            <optgroup label="כיתה שלמה">
              {classes.map((c) => (
                <option key={c.id} value={`class:${c.id}`}>
                  כל הכיתה: {c.name}
                </option>
              ))}
            </optgroup>
          )}
          {groups.map((g) => (
            <optgroup key={g.name} label={`בפרטי, ${g.name}`}>
              {g.people.map((p) => (
                <option key={p.uid} value={`person:${p.uid}`}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <label>
        ההודעה
        <textarea rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {error && <p className="feedback wrong">{error}</p>}
      {sent && (
        <p className="feedback right" role="status">
          {sent}
        </p>
      )}
      <button className="button primary" disabled={busy}>
        {busy ? 'שולח…' : 'שליחה'}
      </button>
    </form>
  )
}
