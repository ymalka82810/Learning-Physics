import { useState, type FormEvent } from 'react'
import { loadPeople, type Student } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { errorText } from '../shared/errors'
import type { Inquiry } from '../shared/types'
import { sendPersonal } from './inquiries'
import { InquiryList } from './MessagesPage'

/** פניות על האתר שמחכות למנהל. לכיתה ולתלמידים כותבים בצ'אט. */
export function AdminMessagesPage({ inbox }: { inbox: Inquiry[] | null }) {
  const { role } = useSession()
  const { data, error } = useLoaded(async () => {
    return { people: await loadPeople(role!) }
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!inbox || !data) return <Loading />
  // בלי כיתה אין צ'אט, ולכן להם כותבים כאן
  const alone = data.people.filter((p) => !p.classId)
  const waiting = inbox.filter((i) => i.status !== 'answered')
  const rest = inbox.filter((i) => i.status === 'answered')
  return (
    <>
      {alone.length > 0 && (
        <details>
          <summary className="button">הודעה למי שבלי כיתה</summary>
          <Compose people={alone} />
        </details>
      )}
      <h2>מחכות לתשובה</h2>
      {waiting.length === 0 && <p className="muted">אין הודעות שמחכות.</p>}
      <InquiryList inquiries={waiting} admin />
      {rest.length > 0 && <h2>שיחות קודמות</h2>}
      <InquiryList inquiries={rest} admin />
    </>
  )
}

function Compose({ people }: { people: Student[] }) {
  const session = useSession()
  const [to, setTo] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSent(null)
    if (!to) return setError('בחרו למי לשלוח.')
    if (!text.trim()) return setError('כתבו כמה מילים לפני השליחה.')
    setBusy(true)
    setError(null)
    try {
      const person = people.find((p) => p.uid === to)!
      await sendPersonal(session, person, text)
      setSent(`נשלח אל ${person.name}.`)
      setText('')
    } catch (e) {
      setError(errorText(e))
    }
    setBusy(false)
  }

  return (
    <form className="card" onSubmit={submit}>
      <Picker
        label="אל"
        value={to}
        options={people.map((p) => ({ value: p.uid, name: p.name }))}
        onChange={setTo}
      />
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
