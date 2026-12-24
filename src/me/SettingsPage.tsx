import { signOut } from 'firebase/auth'
import type { ClassInfo } from '../admin/data'
import { useClassName } from '../account/classes'
import { deleteAccount } from '../account/deleteAccount'
import { deleteClass } from '../admin/deleteClass'
import { JoinStatus } from '../account/JoinClassPage'
import { LeaveClass } from '../account/LeaveClass'
import { useSession } from '../account/session'
import { chatClassIds } from '../chat/chat'
import type { MyCard } from '../game/card'
import { INFO } from '../info/pages'
import { G_OPTIONS } from '../physics/dynamics'
import { Picker } from '../play/Picker'
import { Formula } from '../questions/Formula'
import { NOTATION, QUANTITIES, type Quantity } from '../questions/notation'
import { Confirm } from '../shared/Confirm'
import { auth } from '../shared/firebase'
import { useGravity } from '../shared/gravity'
import { OWNER_UID } from '../shared/owner'
import { setStudentMode, useStudentMode } from '../shared/studentMode'
import { teachesClass } from '../game/card'
import { currentNotation } from '../shared/notation'
import { chooseClass, useTeacher } from '../teacher/current'
import { usePlanSaver } from '../teacher/usePlanSaver'
import { useTheme, type Theme } from '../shared/theme'
import { Icon, MenuRow } from './Rows'

const THEMES: { value: Theme; name: string }[] = [
  { value: 'yellow', name: 'צהוב' },
  { value: 'light', name: 'בהיר' },
  { value: 'dark', name: 'שחור' },
  { value: 'auto', name: 'כמו במכשיר' },
]

/** מסך ההגדרות: בחירה קצרה נעשית בשורה עצמה, וכל השאר נפתח בעמוד משלו */
export function SettingsPage({ card, needsClass, siteWaiting }: { card: MyCard; needsClass?: boolean; siteWaiting: number }) {
  const [theme, setTheme] = useTheme()
  const notation = currentNotation()
  const [gravity, setGravity] = useGravity()
  const { user, profile, role } = useSession()
  const className = useClassName(profile.classId)
  // למורה אין ציונים, נקודות או כרטיס בכיתה. רק מורה של כיתה שגם לומד אצל מורה אחר רואה כאן את הכיתה ההיא
  const studies = !role || (role.role === 'class' && profile.classId !== null && !teachesClass(role, profile.classId))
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
            <small>{role ? 'במטר לשנייה בריבוע, לתצוגה שלכם. כל תלמיד בוחר לעצמו' : 'במטר לשנייה בריבוע. במבחן המורה קובע'}</small>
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
        <MenuRow href="#/me/notation" icon="notation" name={role ? 'הסימונים בכיתה' : 'סימונים בנוסחאות'} value={<bdi>{QUANTITIES.slice(0, 5).map((q) => notation[q]).join(', ')}</bdi>} />
      </ul>

      <h2 className="menu-group">{needsClass ? 'חשבון' : 'כיתה וחשבון'}</h2>
      <ul className="list">
        {!needsClass && role && <TeacherClassRows head={role.role === 'head'} />}
        {!needsClass && studies && (
          <>
            <MenuRow href="#/me/class" icon="class" name={role ? 'הכיתה שאני לומד בה' : 'הכיתה שלי'} value={profile.classId ? (className ?? 'טוען…') : 'לא בכיתה'} />
            {profile.classId && <MenuRow href="#/me/stats" icon="eye" name="מה הכיתה רואה עליי" value={card.shown.length === 0 ? 'שם ונקודות' : `ועוד ${card.shown.length}`} />}
          </>
        )}
        <MenuRow href="#/me/account" icon="account" name={role ? 'יציאה מהחשבון' : 'יציאה ומחיקת חשבון'} />
        {!needsClass && role?.role === 'head' && <DeleteClassRow />}
      </ul>

      <h2 className="menu-group">על האתר</h2>
      <ul className="list">
        <MenuRow href="#/me/about" icon="about" name={INFO.about} />
        <MenuRow href="#/me/privacy" icon="privacy" name={INFO.privacy} />
        <MenuRow href="#/messages/site" icon="weak" name={role ? 'פניות על האתר' : 'פנייה לצוות האתר'} badge={siteWaiting} />
        <MenuRow href="#/me/terms" icon="terms" name={INFO.terms} />
      </ul>
    </>
  )
}

/** הכיתה שהמורה עובד איתה, ופתיחת כיתה נוספת. רק מנהל ראשי פותח כיתות */
function TeacherClassRows({ head }: { head: boolean }) {
  const { classes, info } = useTeacher()
  return (
    <>
      {info && classes && (
        <li className="menu-pick">
          <Icon name="class" />
          <span className="menu-name">הכיתה</span>
          {classes.length > 1 ? (
            <Picker bare label="הכיתה שעובדים איתה עכשיו" value={info.id} options={classes.map((c) => ({ value: c.id, name: c.name }))} onChange={chooseClass} />
          ) : (
            <small>{info.name}</small>
          )}
        </li>
      )}
      {head && <MenuRow href="#/admin/classes" icon="class" name={classes?.length === 0 ? 'פתיחת כיתה' : 'פתיחת כיתה נוספת'} />}
    </>
  )
}

/** מוחקים את הכיתה שכתובה בראש המסך */
function DeleteClassRow() {
  const { info } = useTeacher()
  if (!info) return null
  return (
    <li className="menu-pick">
      <Icon name="trash" />
      <span className="menu-name">
        מחיקת כיתה
        <small>{info.name}</small>
      </span>
      {/* key: אחרי החלפת כיתה לא נשארת פתוחה אזהרה על הקודמת */}
      <Confirm key={info.id} label="מחיקה" className="button small quiet danger" title={`למחוק את הכיתה ״${info.name}״?`} action="כן, למחוק את הכיתה" onConfirm={() => deleteClass(info.id)}>
        <p>המטלות, המבחנים, התשובות והציונים בהם, הצ'אט, השיחות הפרטיות ולוח המובילים של הכיתה יימחקו, ואי אפשר לשחזר אותם.</p>
        <p>התלמידים יוצאים מהכיתה, והנקודות והסקינים נשארים אצלם.</p>
      </Confirm>
    </li>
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

/** הסימונים של הכיתה: המורה בוחר לכיתה שבראש המסך, והתלמיד רק רואה */
export function NotationPage() {
  const { profile, role } = useSession()
  const { info } = useTeacher()
  if (role) return info ? <ClassNotation key={info.id} info={info} /> : <p>קודם צריך כיתה, ואז אפשר לקבוע איך מסמנים בה.</p>
  return (
    <>
      <p className="muted">{profile.classId ? 'כך מסמנים בכיתה שלכם. את הסימונים קובע המורה.' : 'אלה הסימונים הנפוצים. אחרי שתצטרפו לכיתה יופיעו כאן הסימונים שקבע המורה.'}</p>
      <Signs />
    </>
  )
}

function ClassNotation({ info }: { info: ClassInfo }) {
  const { error, save } = usePlanSaver(info.id)
  return (
    <>
      <p className="muted">כך ייכתבו הנוסחאות, הפתרונות והתרשימים אצל כל תלמידי {info.name}. כל שינוי נשמר מיד. טקסט שכתבתם בעצמכם לא משתנה.</p>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <Signs onPick={(quantity, sign) => save({ [`notation.${quantity}`]: sign })} />
    </>
  )
}

function Signs({ onPick }: { onPick?: (quantity: Quantity, sign: string) => void }) {
  const notation = currentNotation()
  return (
    <ul className="list">
      {QUANTITIES.map((q) => (
        <li key={q} className="row">
          <span>
            <strong>{NOTATION[q].name}</strong>
            <small dir="ltr" style={{ textAlign: 'right' }}>
              <Formula math={NOTATION[q].sample} />
            </small>
          </span>
          {onPick ? (
            <Picker bare dir="ltr" label={NOTATION[q].name} value={notation[q]} options={NOTATION[q].options.map((sign) => ({ value: sign, name: sign }))} onChange={(sign) => onPick(q, sign)} />
          ) : (
            <bdi>{notation[q]}</bdi>
          )}
        </li>
      ))}
    </ul>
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
