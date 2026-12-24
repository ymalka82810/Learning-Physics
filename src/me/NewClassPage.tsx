import { useState, type FormEvent } from 'react'
import { createClass } from '../admin/data'
import { errorText } from '../shared/errors'
import { chooseClass } from '../teacher/current'

/** פתיחת כיתה, למנהל הראשי. הכיתה החדשה נעשית הכיתה שעובדים איתה. settings: הכתובת של הגדרות הכיתה */
export function NewClassPage({ settings = (id) => `admin/${id}/settings` }: { settings?: (id: string) => string }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [opened, setOpened] = useState<{ id: string; name: string } | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const written = name.trim()
    if (!written) return
    setBusy(true)
    setError(null)
    try {
      const id = await createClass(written)
      chooseClass(id)
      setOpened({ id, name: written })
      setName('')
    } catch (e) {
      setError(errorText(e))
    }
    setBusy(false)
  }

  return (
    <>
      {opened && (
        <div className="card">
          <p>הכיתה ״{opened.name}״ נפתחה. עכשיו שולחים לתלמידים את קישור ההזמנה.</p>
          <a className="button primary" href={`#/${settings(opened.id)}`}>
            לקישור ההזמנה
          </a>
        </div>
      )}
      <form className="card" onSubmit={submit}>
        <label>
          שם כיתה חדשה
          <input maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="button primary" disabled={busy || !name.trim()}>
          פתיחת כיתה
        </button>
      </form>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
