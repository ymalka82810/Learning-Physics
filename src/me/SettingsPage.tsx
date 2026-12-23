import { signOut } from 'firebase/auth'
import { useClassName } from '../account/classes'
import { deleteAccount } from '../account/deleteAccount'
import { JoinStatus } from '../account/JoinClassPage'
import { LeaveClass } from '../account/LeaveClass'
import { useSession } from '../account/session'
import { chatClassIds } from '../chat/chat'
import type { MyCard } from '../game/card'
import { INFO } from '../info/pages'
import { G_OPTIONS } from '../physics/dynamics'
import { Picker } from '../play/Picker'
import { Formula } from '../questions/Formula'
import { NOTATION, QUANTITIES } from '../questions/notation'
import { Confirm } from '../shared/Confirm'
import { auth } from '../shared/firebase'
import { useGravity } from '../shared/gravity'
import { OWNER_UID } from '../shared/owner'
import { setStudentMode, useStudentMode } from '../shared/studentMode'
import { teaches } from '../tasks/data'
import { useNotation } from '../shared/notation'
import { useTheme, type Theme } from '../shared/theme'
import { Icon, MenuRow } from './Rows'

const THEMES: { value: Theme; name: string }[] = [
  { value: 'yellow', name: 'צהוב' },
  { value: 'light', name: 'בהיר' },
  { value: 'dark', name: 'שחור' },
  { value: 'auto', name: 'כמו במכשיר' },
]

/** מסך ההגדרות: בחירה קצרה נעשית בשורה עצמה, וכל השאר נפתח בעמוד משלו */
export function SettingsPage({ card, needsClass }: { card: MyCard; needsClass?: boolean }) {
  const [theme, setTheme] = useTheme()
  const [notation] = useNotation()
  const [gravity, setGravity] = useGravity()
  const { user, profile, role } = useSession()
  const className = useClassName(profile.classId)
  return (
    <>
      {user.uid === OWNER_UID && <ModeSwitch inClass={profile.classId !== null} />}
      <h2 className="menu-group">תצוגה</h2>
      <ul className="list">
        <li className="menu-pick">
          <Icon name="theme" />
          <span className="menu-name">צבעי האתר</span>
          <Picker bare label="צבעי האתר" value={theme} options={THEMES} onChange={setTheme} />
        </li>
      </ul>

      <h2 className="menu-group">פיזיקה</h2>
      <ul className="list">
        <li className="menu-pick">
          <Icon name="gravity" />
          <span className="menu-name">
            תאוצת הכובד
            <small>במטר לשנייה בריבוע</small>
          </span>
          <Picker
            bare
            dir="ltr"
            label="תאוצת הכובד, g"
            value={String(gravity)}
            options={G_OPTIONS.map((g) => ({ value: String(g), name: `g = ${g}` }))}
            onChange={(g) => setGravity(G_OPTIONS.find((o) => String(o) === g)!)}
          />
        </li>
        <MenuRow href="#/me/notation" icon="notation" name="סימונים בנוסחאות" value={<bdi>{QUANTITIES.map((q) => notation[q]).join(', ')}</bdi>} />
      </ul>

      <h2 className="menu-group">{needsClass ? 'חשבון' : 'כיתה וחשבון'}</h2>
      <ul className="list">
        {!needsClass && (
          <>
            {/* הכיתה שמורה לומד בה, לא זו שהוא מלמד. למורה שלא לומד בשום כיתה אין כאן מה להציג */}
            {(profile.classId || !role) && <MenuRow href="#/me/class" icon="class" name={role ? 'הכיתה שאני לומד בה' : 'הכיתה שלי'} value={profile.classId ? (className ?? 'טוען…') : 'לא בכיתה'} />}
            {profile.classId && !(role && teaches({ role }, profile.classId)) && (
              <MenuRow href="#/me/stats" icon="eye" name="מה הכיתה רואה עליי" value={card.shown.length === 0 ? 'שם ונקודות' : `ועוד ${card.shown.length}`} />
            )}
          </>
        )}
        <MenuRow href="#/me/account" icon="account" name="יציאה ומחיקת חשבון" />
      </ul>

      <h2 className="menu-group">על האתר</h2>
      <ul className="list">
        <MenuRow href="#/me/about" icon="about" name={INFO.about} />
        <MenuRow href="#/me/privacy" icon="privacy" name={INFO.privacy} />
        <MenuRow href="#/me/terms" icon="terms" name={INFO.terms} />
      </ul>
    </>
  )
}

/** רק למנהל האתר: מעבר בין האתר כמו שמורה רואה אותו לבין מה שתלמיד רואה */
function ModeSwitch({ inClass }: { inClass: boolean }) {
  const student = useStudentMode()
  return (
    <>
      <h2 className="menu-group">מנהל האתר</h2>
      <ul className="list">
        <li className="menu-pick">
          <Icon name="eye" />
          <span className="menu-name">
            {student ? 'מצב תלמיד' : 'מצב מורה'}
            {student && !inClass && <small>מטלות וצ׳אט יופיעו אחרי שתצטרף לכיתה בקישור ההזמנה שלה</small>}
          </span>
          <button type="button" className="button small" onClick={() => setStudentMode(!student)}>
            {student ? 'מעבר למצב מורה' : 'מעבר למצב תלמיד'}
          </button>
        </li>
      </ul>
    </>
  )
}

export function NotationPage() {
  const [notation, setNotation] = useNotation()
  return (
    <>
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
    </>
  )
}

export function MyClassPage() {
  const { profile } = useSession()
  const className = useClassName(profile.classId)
  if (!profile.classId) return <JoinStatus />
  return (
    <div className="card row">
      <span>{className ?? 'טוען…'}</span>
      <LeaveClass />
    </div>
  )
}

export function AccountPage() {
  const { user, profile, actualRole } = useSession()
  return (
    <>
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
          onConfirm={() => deleteAccount(user, profile.classId, actualRole !== null, chatClassIds(profile))}
        >
          <p>הנקודות, התפוחים, הסקינים, התשובות והשיחות שלך יימחקו, ואי אפשר לשחזר אותם.</p>
          <p>ייתכן שגוגל תבקש להיכנס שוב לפני המחיקה.</p>
        </Confirm>
      </div>
    </>
  )
}
