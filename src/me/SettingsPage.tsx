import { signOut } from 'firebase/auth'
import type { ClassInfo } from '../admin/data'
import { useClassName } from '../account/classes'
import { deleteAccount } from '../account/deleteAccount'
import { JoinStatus } from '../account/JoinClassPage'
import { LeaveClass } from '../account/LeaveClass'
import { useSession } from '../account/session'
import { chatClassIds } from '../chat/chat'
import { WallRow } from '../chat/WallRow'
import type { MyCard } from '../game/card'
import { INFO } from '../info/pages'
import { G_OPTIONS } from '../physics/dynamics'
import { Picker } from '../play/Picker'
import { signOutPush } from '../push/push'
import { PushRow } from '../push/PushPage'
import { Formula } from '../questions/Formula'
import { NOTATION, QUANTITIES, type Quantity } from '../questions/notation'
import { Confirm } from '../shared/Confirm'
import { auth } from '../shared/firebase'
import { useGravity } from '../shared/gravity'
import { chooseView, useChoice, type Choice } from '../shared/view'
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

export function ThemeRow() {
  const [theme, setTheme] = useTheme()
  return (
    <li className="menu-pick">
      <Icon name="theme" />
      <span className="menu-name">צבעי האתר</span>
      <Picker bare label="צבעי האתר" value={theme} options={THEMES} onChange={setTheme} />
    </li>
  )
}

/** מסך ההגדרות: בחירה קצרה נעשית בשורה עצמה, וכל השאר נפתח בעמוד משלו */
export function SettingsPage({ card, needsClass, siteWaiting }: { card: MyCard; needsClass?: boolean; siteWaiting: number }) {
  const notation = currentNotation()
  const [gravity, setGravity] = useGravity()
  const { profile, role, demo } = useSession()
  const className = useClassName(profile.classId)
  // למורה אין ציונים, נקודות או כרטיס בכיתה. רק מורה של כיתה שגם לומד אצל מורה אחר רואה כאן את הכיתה ההיא
  const studies = !role || (role.role === 'class' && profile.classId !== null && !teachesClass(role, profile.classId))
  return (
    <>
      <ViewSwitch />
      <h2 className="menu-group">תצוגה והתראות</h2>
      <ul className="list">
        <ThemeRow />
        {studies && <WallRow awards={profile.awards} />}
        <PushRow />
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
        {!needsClass && role && <TeacherClassRows />}
        {!needsClass && studies && (
          <>
            <MenuRow href="#/me/class" icon="class" name={role ? 'הכיתה שאני לומד בה' : 'הכיתה שלי'} value={profile.classId ? (className ?? 'טוען…') : 'לא בכיתה'} />
            {profile.classId && <MenuRow href="#/me/stats" icon="eye" name="מה הכיתה רואה עליי" value={card.shown.length === 0 ? 'שם ונקודות' : `ועוד ${card.shown.length}`} />}
          </>
        )}
        {!demo && <MenuRow href="#/me/new-class" icon="class" name={role ? 'פתיחת כיתה נוספת' : 'מורים: פתיחת כיתה'} />}
        <MenuRow href="#/me/account" icon="account" name={role || demo ? 'יציאה מהחשבון' : 'יציאה ומחיקת חשבון'} />
      </ul>

      <h2 className="menu-group">על האתר</h2>
      <ul className="list">
        <MenuRow href="#/me/about" icon="about" name={INFO.about} />
        <MenuRow href="#/me/privacy" icon="privacy" name={INFO.privacy} />
        <MenuRow href="#/messages/site" icon="weak" name="פנייה לצוות האתר" badge={siteWaiting} />
        <MenuRow href="#/me/terms" icon="terms" name={INFO.terms} />
      </ul>
    </>
  )
}

/** הכיתה שהמורה עובד איתה */
function TeacherClassRows() {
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
    </>
  )
}

const VIEWS: { value: Choice; name: string }[] = [
  { value: 'site', name: 'מנהל אתר' },
  { value: 'own', name: 'החשבון שלי' },
  { value: 'teacher', name: 'מורה לדוגמה' },
  { value: 'student', name: 'תלמיד לדוגמה' },
]

/** רק למנהל האתר: הניהול, החשבון שלו כמו כל אחד, או מורה ותלמיד בכיתה לדוגמה */
export function ViewSwitch() {
  const { owner, demo, view } = useSession()
  const choice = useChoice()
  if (!owner) return null
  // משתמש במצב מנהל אתר יכול לעבור לבדיקות, ומהן או מהחשבון שלו רק חוזרים אליו
  const options = VIEWS.filter((v) => view === 'site' || demo || v.value === 'site' || v.value === 'own')
  return (
    <>
      <h2 className="menu-group">מנהל האתר</h2>
      <ul className="list">
        <li className="menu-pick">
          <Icon name="eye" />
          <span className="menu-name">
            התפקיד שמוצג
            <small>
              {view === 'site'
                ? 'מורה ותלמיד לדוגמה הם לבדיקה, בכיתה בלי תלמידים אמיתיים'
                : demo
                  ? 'בדיקה בכיתה לדוגמה. אין כאן תלמידים אמיתיים'
                  : 'האתר לפי הכיתות שלכם, כמו כל משתמש'}
            </small>
          </span>
          <Picker bare label="התפקיד שמוצג" value={choice} options={options} onChange={chooseView} />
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
  const { profile, demo } = useSession()
  const className = useClassName(profile.classId)
  if (!profile.classId) return <JoinStatus />
  return (
    <div className="card row">
      <span>{className ?? 'טוען…'}</span>
      {!demo && <LeaveClass />}
    </div>
  )
}

export function AccountPage() {
  const { user, profile, actualRole, demo } = useSession()
  return (
    <>
      <p className="muted">
        נכנסתם עם <span dir="ltr">{profile.email}</span>
      </p>
      <div className="actions">
        <Confirm label="יציאה מהחשבון" title="לצאת מהחשבון?" action="כן, לצאת" onConfirm={() => signOutPush().then(() => signOut(auth))}>
          <p>הכול נשמר. כדי להמשיך לשחק תצטרכו להיכנס שוב עם גוגל.</p>
        </Confirm>
        {/* בכיתה לדוגמה מוצג פרופיל אחר מהשמור, ולכן לא מוחקים משם */}
        {!demo && <Confirm
          label="מחיקת החשבון"
          className="button delete"
          title="למחוק את החשבון לתמיד?"
          action="כן, למחוק הכול"
          onConfirm={() => deleteAccount(user, profile.classId, actualRole?.classIds ?? null, chatClassIds(profile))}
        >
          <p>הנקודות, התפוחים, הסקינים, התשובות והשיחות שלך יימחקו, ואי אפשר לשחזר אותם.</p>
          <p>ייתכן שגוגל תבקש להיכנס שוב לפני המחיקה.</p>
        </Confirm>}
      </div>
    </>
  )
}
