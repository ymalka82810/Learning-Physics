import { useState, type FormEvent } from 'react'
import { useSession } from '../account/session'
import { errorText } from '../shared/errors'
import type { AttachedQuestion, InquiryType } from '../shared/types'
import { sendInquiry, TYPE_NAMES } from './inquiries'

export function InquiryForm({ types, question = null }: { types: InquiryType[]; question?: AttachedQuestion | null }) {
  const session = useSession()
  const [type, setType] = useState(types[0]!)
  const [text, setText] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return setError('כתבו כמה מילים לפני השליחה.')
    setError(null)
    setState('sending')
    try {
      await sendInquiry(session, { type, text, question })
      setText('')
      setState('sent')
    } catch (e) {
      setError(errorText(e))
      setState('idle')
    }
  }

  if (state === 'sent')
    return (
      <div className="card" role="status">
        <p>הפנייה נשלחה למנהלים. התשובה תופיע בהודעות.</p>
        <button className="button small" onClick={() => setState('idle')}>
          פנייה נוספת
        </button>
      </div>
    )

  return (
    <form className="card" onSubmit={submit}>
      <label>
        סוג הפנייה
        <select value={type} onChange={(e) => setType(e.target.value as InquiryType)}>
          {types.map((t) => (
            <option key={t} value={t}>
              {TYPE_NAMES[t]}
            </option>
          ))}
        </select>
      </label>
      <label>
        מה תרצו לכתוב?
        <textarea rows={4} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      {question && <p className="muted">השאלה, המספרים והתשובה שכתבת מצורפים אוטומטית.</p>}
      {type === 'bug' && <p className="muted">סוג המכשיר והדפדפן מצורפים אוטומטית.</p>}
      {error && <p className="feedback wrong">{error}</p>}
      <button className="button primary" disabled={state === 'sending'}>
        {state === 'sending' ? 'שולח…' : 'שליחה למנהלים'}
      </button>
    </form>
  )
}
