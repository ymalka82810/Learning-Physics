import { useState } from 'react'
import { isEmail } from '../account/inviteId'
import { when } from '../messages/when'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { Confirm } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import { go } from '../shared/router'
import { deleteClass } from './deleteClass'
import { appointByEmail, cancelInvite, closeJoining, loadManagers, openJoining, replaceCode, setManager, type ClassInfo } from './data'
import { useLoaded } from './useLoaded'

/** למנהל הראשי בלבד: קישור ההזמנה, ומי מנהל את הכיתה. after: לאן עוברים אחרי מחיקת הכיתה */
export function ClassSettings({ info, onChange, after = 'class' }: { info: ClassInfo; onChange: (action: () => Promise<void>) => Promise<void>; after?: string }) {
  return (
    <>
      <Invite info={info} onReplace={() => onChange(() => replaceCode(info))} />
      {info.codes[0] && <OpenJoining info={info} onSaved={() => onChange(async () => {})} />}
      <Managers info={info} />
      <Delete info={info} after={after} />
    </>
  )
}

function Delete({ info, after }: { info: ClassInfo; after: string }) {
  return (
    <>
      <h2 className="delete-title">מחיקת הכיתה</h2>
      <div className="card">
        <Confirm
          label={`מחיקת הכיתה ${info.name}`}
          className="button delete"
          title={`למחוק את הכיתה ״${info.name}״?`}
          action="כן, למחוק את הכיתה"
          typed={info.name}
          onConfirm={async () => {
            await deleteClass(info.id)
            go(after)
          }}
        >
          <p>המטלות, המבחנים, התשובות והציונים בהם, הצ'אט, השיחות הפרטיות ולוח המובילים של הכיתה יימחקו, ואי אפשר לשחזר אותם.</p>
          <p>התלמידים יוצאים מהכיתה, והנקודות והסקינים נשארים אצלם.</p>
        </Confirm>
      </div>
    </>
  )
}

function Invite({ info, onReplace }: { info: ClassInfo; onReplace: () => Promise<void> }) {
  const [copied, setCopied] = useState(false)
  const code = info.codes[0]
  const link = `${window.location.href.split('#')[0]}#/join/${code}`

  async function share() {
    // בטלפון נפתח חלון השיתוף. במחשב הקישור מועתק.
    if (navigator.share) {
      await navigator.share({ title: `הצטרפות לכיתה ${info.name}`, url: link }).catch(() => {})
      return
    }
    await navigator.clipboard.writeText(link)
    setCopied(true)
  }

  return (
    <>
      <h2>הזמנת תלמידים</h2>
      <div className="card">
        <p className="muted">מי שפותח את הקישור מבקש להצטרף, ונכנס לכיתה רק אחרי אישור בעמוד ״תלמידים״, אלא אם פתחתם כניסה בלי אישור.</p>
        <div className="actions">
          {code && (
            <button className="button primary" onClick={() => share().catch(console.error)}>
              {copied ? 'הקישור הועתק' : 'שליחת קישור הזמנה'}
            </button>
          )}
          <Confirm label="ביטול הקישור ויצירת חדש" className="button quiet" title="לבטל את הקישור?" action="כן, לבטל" onConfirm={onReplace}>
            <p>מי שקיבל את הקישור הישן ועוד לא הצטרף, יצטרך קישור חדש. מי שכבר בכיתה נשאר בה.</p>
          </Confirm>
        </div>
      </div>
    </>
  )
}

const HOURS = { '1': 'שעה', '24': 'יום', '72': 'שלושה ימים', '168': 'שבוע' }

/** כניסה בקישור בלי אישור, לזמן מוגבל. נסגרת לבד */
function OpenJoining({ info, onSaved }: { info: ClassInfo; onSaved: () => Promise<void> }) {
  const [hours, setHours] = useState<keyof typeof HOURS>('24')
  const [error, setError] = useState<string | null>(null)
  const open = (info.openUntil?.toMillis() ?? 0) > Date.now()

  async function close() {
    setError(null)
    try {
      await closeJoining(info)
      await onSaved()
    } catch (e) {
      setError(errorText(e))
    }
  }

  return (
    <>
      <h2>כניסה בלי אישור</h2>
      <div className="card">
        {open ? (
          <>
            <p>
              <strong>הכניסה פתוחה עד {when(info.openUntil!)}.</strong> מי שפותח את הקישור נכנס לכיתה מיד. אחר כך היא נסגרת לבד.
            </p>
            <button className="button quiet" onClick={close}>
              לסגור עכשיו
            </button>
          </>
        ) : (
          <>
            <Picker label="לכמה זמן לפתוח" value={hours} options={Object.entries(HOURS).map(([value, name]) => ({ value: value as keyof typeof HOURS, name }))} onChange={setHours} />
            <Confirm
              label="פתיחת הכניסה"
              title={`לפתוח את הכניסה ל${info.name}?`}
              action="כן, לפתוח"
              onConfirm={async () => {
                await openJoining(info, Number(hours))
                await onSaved()
              }}
            >
              <p>במשך {HOURS[hours]}, כל מי שיש לו את הקישור ייכנס לכיתה בלי אישור, ויראה את שמות התלמידים ואת הצ'אט. אחר כך הכניסה נסגרת לבד.</p>
            </Confirm>
          </>
        )}
        {error && (
          <p className="feedback wrong" role="alert">
            {error}
          </p>
        )}
      </div>
    </>
  )
}

function Managers({ info }: { info: ClassInfo }) {
  const { data, error, run } = useLoaded(() => loadManagers(info.id))
  const [chosen, setChosen] = useState('')
  const person = data?.others.find((p) => p.uid === chosen)
  return (
    <>
      <h2>מורי הכיתה</h2>
      {error && <p className="feedback wrong">{error}</p>}
      {!data && !error && <Loading />}
      {data && (
        <>
          <p className="muted">מורה רואה את התלמידים של הכיתה, קובע מה פתוח להם ועונה להודעות. אפשר למנות אותו אדם למורה בכמה כיתות.</p>
          <ul className="list">
            {data.managers.map((p) => (
              <li key={p.uid} className="row">
                <span>{p.name}</span>
                <Confirm label="ביטול המינוי" className="button small quiet danger" title={`לבטל את המינוי של ${p.name}?`} action="כן, לבטל" onConfirm={() => run(() => setManager(p.uid, info.id, false))}>
                  <p>הגישה לנתונים של {info.name} תיסגר מיד.</p>
                </Confirm>
              </li>
            ))}
            {data.invited.map((email) => (
              <li key={email} className="row">
                <span>
                  <bdi dir="ltr">{email}</bdi>
                  <small>עוד לא נכנס לאתר. בכניסה הראשונה ייעשה מורה</small>
                </span>
                <Confirm label="ביטול המינוי" className="button small quiet danger" title="לבטל את המינוי?" action="כן, לבטל" onConfirm={() => run(() => cancelInvite(email, info.id))}>
                  <p>בכניסה לאתר החשבון הזה לא יקבל גישה של מורה.</p>
                </Confirm>
              </li>
            ))}
          </ul>
          <div className="card">
            {data.others.length > 0 ? (
              <>
                <Picker label="מינוי מורה" value={person?.uid ?? ''} options={data.others.map((p) => ({ value: p.uid, name: p.name }))} onChange={setChosen} />
                {person && (
                  <Confirm label={`מינוי ${person.name}`} title={`למנות את ${person.name} למורה של ${info.name}?`} action="כן, למנות" onConfirm={() => run(() => setManager(person.uid, info.id, true))}>
                    <p>תיפתח גישה לכל הנתונים וההודעות של התלמידים בכיתה הזאת.</p>
                  </Confirm>
                )}
              </>
            ) : null}
            <p className="muted">מי שלא ברשימה עוד לא נכנס לאתר. אפשר למנות אותו מראש לפי כתובת הדואר.</p>
          </div>
          <InviteTeacher info={info} onSend={(email) => run(() => appointByEmail(email, info.id))} />
        </>
      )}
    </>
  )
}

/** מינוי מראש, למי שעוד לא נכנס לאתר */
function InviteTeacher({ info, onSend }: { info: ClassInfo; onSend: (email: string) => Promise<void> }) {
  const [email, setEmail] = useState('')
  return (
    <div className="card">
      <label>
        מינוי מראש, לפי הדואר של חשבון גוגל
        <input type="email" dir="ltr" autoComplete="off" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      {isEmail(email) && (
        <Confirm
          label="מינוי מראש"
          title={`למנות מורה ל${info.name}?`}
          action="כן, למנות"
          onConfirm={async () => {
            await onSend(email)
            setEmail('')
          }}
        >
          <p>
            מי שייכנס לאתר עם <bdi dir="ltr">{email.trim()}</bdi> ייעשה מורה לבד, ותיפתח לו גישה לכל הנתונים וההודעות של התלמידים בכיתה. כדאי לבדוק שהכתובת מדויקת.
          </p>
        </Confirm>
      )}
    </div>
  )
}
