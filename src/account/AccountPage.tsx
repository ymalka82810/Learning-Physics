import { signOut } from 'firebase/auth'
import { useState } from 'react'
import { ProgressList } from '../home/HomePage'
import { errorText } from '../shared/errors'
import { auth } from '../shared/firebase'
import { useClassName } from './classes'
import { deleteAccount } from './deleteAccount'
import { JoinClassForm } from './JoinClassPage'
import { useSession } from './session'

export function AccountPage() {
  const { user, profile, role } = useSession()
  const className = useClassName(profile.classId)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(user, profile.classId)
    } catch (e) {
      setError(errorText(e))
      setBusy(false)
    }
  }

  return (
    <>
      <h1>חשבון</h1>
      <div className="row card">
        <span>
          <strong>{profile.name}</strong>
          <small dir="ltr">{profile.email}</small>
          {role && <small>{role.role === 'head' ? 'מנהל ראשי' : 'מנהל כיתה'}</small>}
        </span>
        {profile.photo && <img className="photo" src={profile.photo} alt="" referrerPolicy="no-referrer" />}
      </div>

      <h2>הכיתה שלי</h2>
      {profile.classId ? <p>{className ?? 'טוען…'}</p> : <JoinClassForm />}

      <h2>ההתקדמות שלי</h2>
      <ProgressList />

      <h2>יציאה ומחיקה</h2>
      <div className="actions">
        <button className="button" onClick={() => signOut(auth)}>
          יציאה מהחשבון
        </button>
        {!confirming && (
          <button className="button danger" onClick={() => setConfirming(true)}>
            מחיקת החשבון
          </button>
        )}
      </div>
      {confirming && (
        <div className="card">
          <p>
            <strong>למחוק את החשבון?</strong> התשובות, ההתקדמות והפניות שלך יימחקו לתמיד. ייתכן שגוגל תבקש להיכנס שוב
            לפני המחיקה.
          </p>
          <div className="actions">
            <button className="button danger" disabled={busy} onClick={remove}>
              {busy ? 'מוחק…' : 'כן, למחוק הכול'}
            </button>
            <button className="button" disabled={busy} onClick={() => setConfirming(false)}>
              ביטול
            </button>
          </div>
        </div>
      )}
      {error && <p className="feedback wrong">{error}</p>}

      {role && (
        <p className="muted">
          מזהה משתמש: <code dir="ltr">{user.uid}</code>{' '}
          <button
            className="button quiet small"
            onClick={() => navigator.clipboard.writeText(user.uid).then(() => setCopied(true), console.error)}
          >
            {copied ? 'הועתק' : 'העתקה'}
          </button>
        </p>
      )}
    </>
  )
}
