import { signOut } from 'firebase/auth'
import { useState } from 'react'
import { useClassName } from '../account/classes'
import { deleteAccount } from '../account/deleteAccount'
import { JoinClassForm } from '../account/JoinClassPage'
import { useSession } from '../account/session'
import { canFocus, enterFocus, leaveFocus, useFocused } from '../focus/focus'
import { errorText } from '../shared/errors'
import { auth } from '../shared/firebase'
import { NOTATION, QUANTITIES } from '../questions/notation'
import { Formula } from '../questions/Formula'
import { useNotation } from '../shared/notation'
import { useTheme, type Theme } from '../shared/theme'

const THEMES: [Theme, string][] = [
  ['auto', 'כמו במכשיר'],
  ['light', 'בהיר'],
  ['dark', 'כהה'],
]

export function SettingsPage() {
  const [theme, setTheme] = useTheme()
  const focused = useFocused()
  const [notation, setNotation] = useNotation()
  const { user, profile, role } = useSession()
  const className = useClassName(profile.classId)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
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
      <h2 id="theme">צבעי האתר</h2>
      <div className="tabs" role="group" aria-labelledby="theme">
        {THEMES.map(([id, name]) => (
          <button key={id} aria-pressed={theme === id} onClick={() => setTheme(id)}>
            {name}
          </button>
        ))}
      </div>

      {canFocus && (
        <>
          <h2>מיקוד</h2>
          <button className="button" onClick={() => (focused ? leaveFocus() : enterFocus()).catch((e: unknown) => setError(errorText(e)))}>
            {focused ? 'יציאה ממסך מלא' : 'מעבר למסך מלא'}
          </button>
        </>
      )}

      <h2>סימונים בנוסחאות</h2>
      <p className="muted">ברירת המחדל היא הסימון הנפוץ. אם במקום שבו אתם לומדים מסמנים אחרת, בחרו כאן.</p>
      <ul className="list">
        {QUANTITIES.map((q) => (
          <li key={q} className="row">
            <span>
              <strong id={`notation-${q}`}>{NOTATION[q].name}</strong>
              <small dir="ltr" style={{ textAlign: 'right' }}>
                <Formula math={NOTATION[q].sample} />
              </small>
            </span>
            <select dir="ltr" aria-labelledby={`notation-${q}`} value={notation[q]} onChange={(e) => setNotation(q, e.target.value)}>
              {NOTATION[q].options.map((sign) => (
                <option key={sign}>{sign}</option>
              ))}
            </select>
          </li>
        ))}
      </ul>

      <h2>הכיתה שלי</h2>
      {profile.classId ? <p>{className ?? 'טוען…'}</p> : <JoinClassForm />}

      <h2>החשבון</h2>
      <p className="muted">
        נכנסתם עם <span dir="ltr">{profile.email}</span>
      </p>
      <div className="actions">
        <button className="button" onClick={() => signOut(auth)}>
          יציאה מהחשבון
        </button>
        {!confirming && (
          <button className="button quiet danger" onClick={() => setConfirming(true)}>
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
          מזהה משתמש, למנהלים: <code dir="ltr">{user.uid}</code>
        </p>
      )}
    </>
  )
}
