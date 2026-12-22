import { useState } from 'react'
import { signOut } from 'firebase/auth'
import { useClassName } from '../account/classes'
import { deleteAccount } from '../account/deleteAccount'
import { JoinClassForm } from '../account/JoinClassPage'
import { LeaveClass } from '../account/LeaveClass'
import { useSession } from '../account/session'
import { Confirm } from '../shared/Confirm'
import { canFocus, enterFocus, leaveFocus, useFocused } from '../focus/focus'
import { errorText } from '../shared/errors'
import { auth } from '../shared/firebase'
import { NOTATION, QUANTITIES } from '../questions/notation'
import { Picker } from '../play/Picker'
import { Formula } from '../questions/Formula'
import { useGravity } from '../shared/gravity'
import { G_OPTIONS } from '../physics/dynamics'
import { useNotation } from '../shared/notation'
import { usePaper, useTheme, type Paper, type Theme } from '../shared/theme'

const PAPERS: [Paper, string][] = [
  ['grid', 'משובץ'],
  ['lines', 'שורות'],
  ['dots', 'נקודות'],
  ['plain', 'חלק'],
]

const THEMES: [Theme, string][] = [
  ['auto', 'כמו במכשיר'],
  ['light', 'בהיר'],
  ['yellow', 'צהוב'],
  ['dark', 'כהה'],
]

export function SettingsPage() {
  const [theme, setTheme] = useTheme()
  const focused = useFocused()
  const [error, setError] = useState<string | null>(null)
  const [paper, setPaper] = usePaper()
  const [notation, setNotation] = useNotation()
  const [gravity, setGravity] = useGravity()
  const { user, profile, role } = useSession()
  const className = useClassName(profile.classId)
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

      <h2 id="paper">מרקם הנייר</h2>
      <div className="tabs" role="group" aria-labelledby="paper">
        {PAPERS.map(([id, name]) => (
          <button key={id} aria-pressed={paper === id} onClick={() => setPaper(id)}>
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
          {error && <p className="feedback wrong">{error}</p>}
        </>
      )}

      <h2 id="gravity">תאוצת הכובד, g</h2>
      <p className="muted">השאלות, הפתרונות והאנימציות מחושבים לפי הערך שתבחרו. במטר לשנייה בריבוע.</p>
      <div className="tabs" role="group" aria-labelledby="gravity">
        {G_OPTIONS.map((g) => (
          <button key={g} aria-pressed={gravity === g} onClick={() => setGravity(g)}>
            {g}
          </button>
        ))}
      </div>

      <h2>סימונים בנוסחאות</h2>
      <p className="muted">ברירת המחדל היא הסימון הנפוץ. אם במקום שבו אתם לומדים מסמנים אחרת, בחרו כאן.</p>
      <ul className="list">
        {QUANTITIES.map((q) => (
          <li key={q} className="row">
            <span>
              <strong>{NOTATION[q].name}</strong>
              <small dir="ltr" style={{ textAlign: 'right' }}>
                <Formula math={NOTATION[q].sample} />
              </small>
            </span>
            <Picker bare dir="ltr" label={NOTATION[q].name} value={notation[q]} options={NOTATION[q].options.map((sign) => ({ value: sign, name: sign }))} onChange={(sign) => setNotation(q, sign)} />
          </li>
        ))}
      </ul>

      <h2>הכיתה שלי</h2>
      {profile.classId ? (
        <div className="row">
          <span>{className ?? 'טוען…'}</span>
          <LeaveClass />
        </div>
      ) : (
        <JoinClassForm />
      )}

      <h2>החשבון</h2>
      <p className="muted">
        נכנסתם עם <span dir="ltr">{profile.email}</span>
      </p>
      <div className="actions">
        <Confirm label="יציאה מהחשבון" title="לצאת מהחשבון?" action="כן, לצאת" onConfirm={() => signOut(auth)}>
          <p>הכול נשמר. כדי להמשיך לשחק תצטרכו להיכנס שוב עם גוגל.</p>
        </Confirm>
        <Confirm
          label="מחיקת החשבון"
          className="button quiet danger"
          title="למחוק את החשבון לתמיד?"
          action="כן, למחוק הכול"
          onConfirm={() => deleteAccount(user, profile.classId, role !== null)}
        >
          <p>הנקודות, התפוחים, הסקינים, התשובות והשיחות שלך יימחקו, ואי אפשר לשחזר אותם.</p>
          <p>ייתכן שגוגל תבקש להיכנס שוב לפני המחיקה.</p>
        </Confirm>
      </div>
    </>
  )
}
