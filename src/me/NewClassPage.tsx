import { useState, type FormEvent } from 'react'
import { askForClass, cancelClassRequest, useMyClassRequest } from '../account/classRequests'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { errorText } from '../shared/errors'

/** בקשה לפתוח כיתה. כל אחד יכול לבקש, ומנהל האתר מאשר */
export function NewClassPage() {
  const { user, profile } = useSession()
  const request = useMyClassRequest(user.uid)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      setName('')
    } catch (e) {
      setError(errorText(e))
    }
    setBusy(false)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim()) void run(() => askForClass(user.uid, profile, name))
  }

  if (request === undefined) return <Loading />
  return (
    <>
      {request?.status === 'waiting' ? (
        <div className="card">
          <h2>הבקשה נשלחה</h2>
          <p>מחכים שמנהל האתר יאשר את הכיתה ״{request.className}״. אחרי האישור האתר ייפתח כאתר של מורה, עם קישור הזמנה לתלמידים.</p>
          <button type="button" className="button quiet" disabled={busy} onClick={() => run(() => cancelClassRequest(user.uid))}>
            ביטול הבקשה
          </button>
        </div>
      ) : (
        <form className="card" onSubmit={submit}>
          {request && <p>הבקשה לפתוח את הכיתה ״{request.className}״ לא אושרה. אפשר לשלוח בקשה חדשה.</p>}
          <p className="muted">פתיחת כיתה היא למורים. שולחים בקשה למנהל האתר, ואחרי האישור אתם המורים שלה. מנהל האתר רואה על הכיתה רק מספרים כלליים, ולא על תלמידים.</p>
          <label>
            שם הכיתה
            <input maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button className="button primary" disabled={busy || !name.trim()}>
            שליחת בקשה
          </button>
        </form>
      )}
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
