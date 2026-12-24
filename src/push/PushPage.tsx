import { useEffect, useState } from 'react'
import { useSession } from '../account/session'
import { useClassIds } from '../chat/unread'
import { MenuRow } from '../me/Rows'
import { canPush, chooseKinds, chosenKinds, KINDS, needsInstall, pushBlocked, pushOn, refreshPush, shouldOffer, stopOffering, turnOff, turnOn, type Kind } from './push'

/** הכיתות שהמשתמש מלמד באמת, גם כשמנהל האתר מסתכל כתלמיד */
function useTeaching() {
  const session = useSession()
  const { actualRole } = session
  const all = useClassIds({ ...session, role: actualRole })
  return actualRole?.role === 'head' ? all : actualRole ? actualRole.classIds : []
}

/** מופעל פעם אחת, כל עוד מחוברים */
export function usePushRefresh() {
  const teaching = useTeaching()
  const { classId } = useSession().profile
  useEffect(() => {
    // השהיה קצרה, כדי שיציאה מכיתה תגיע לשרת לפני שהשולח קורא ממנו
    const timer = setTimeout(() => void refreshPush(teaching), 3000)
    return () => clearTimeout(timer)
  }, [teaching.join(), classId])
}

const BLOCKED = 'ההתראות חסומות לאתר הזה. לוחצים על הסמל שליד כתובת האתר, בוחרים בהרשאות, מאפשרים התראות וחוזרים לכאן.'
const DISMISSED = 'ההתראות עדיין לא אושרו. לוחצים שוב על ״הפעלת התראות״ ובוחרים באישור. אם לא קופצת בקשה, לוחצים על הסמל שליד כתובת האתר ומאפשרים התראות בהרשאות.'

const SILENT = 'הדפדפן חוסם את הבקשה בלי להציג אותה. זה קורה אחרי שסוגרים אותה או מתעלמים ממנה כמה פעמים. כדי לשחרר ב־Chrome: בתפריט שלוש הנקודות בוחרים הגדרות, הגדרות אתרים, כל האתרים, את האתר הזה, ומוחקים ומאפסים. אפשר גם להפעיל את ההתראות בדפדפן אחר.'

/** ההדלקה והכיבוי, לעמוד ההתראות ולהצעה */
function usePush() {
  const teaching = useTeaching()
  const [on, setOn] = useState(pushOn)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [, setChecks] = useState(0)
  const [details, setDetails] = useState('')
  useEffect(() => {
    if (!canPush) return
    // את ההרשאה משנים בתפריט של הדפדפן, אז בודקים שוב כשחוזרים לאתר
    const check = () => {
      setChecks((n) => n + 1)
      setOn(pushOn())
      if (Notification.permission !== 'granted') return
      setError((e) => (e === DISMISSED || e === SILENT ? '' : e))
      setDetails('')
    }
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    let status: PermissionStatus | undefined
    let gone = false
    navigator.permissions?.query({ name: 'notifications' }).then(
      (s) => {
        if (gone) return
        status = s
        s.addEventListener('change', check)
      },
      () => {},
    )
    return () => {
      gone = true
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
      status?.removeEventListener('change', check)
    }
  }, [])
  const blocked = pushBlocked()
  const run = (work: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    setDetails('')
    work()
      .catch((e) => {
        console.warn('push', e)
        setError('זה לא הצליח. בדקו את החיבור לאינטרנט ונסו שוב.')
      })
      .finally(() => {
        setOn(pushOn())
        setBusy(false)
      })
  }
  return {
    on,
    busy,
    blocked,
    /** מה להציג למשתמש, כולל מה ללחוץ כשאין הרשאה */
    error: blocked ? BLOCKED : error,
    details,
    enable: () =>
      run(async () => {
        const refused = await turnOn(teaching)
        if (!refused) return
        setError(refused.silent ? SILENT : DISMISSED)
        setDetails(refused.details)
      }),
    disable: () => run(turnOff),
    choose: (kinds: Kind[]) => run(() => chooseKinds(kinds, teaching)),
  }
}

const INSTALL = 'באייפון ובאייפד מוסיפים קודם את האתר למסך הבית: לוחצים על כפתור השיתוף, ואז על ״הוספה למסך הבית״. פותחים את האתר משם, נכנסים עם גוגל ומפעילים את ההתראות.'

const Details = ({ text }: { text: string }) => (
  <p className="push-details">
    פרטים לתמיכה: <bdi dir="ltr">{text}</bdi>
  </p>
)

/** השורה בהגדרות. מוסתרת כשאין שולח, או כשהדפדפן לא יכול */
export function PushRow() {
  if (!canPush && !needsInstall) return null
  return <MenuRow href="#/me/notifications" icon="bell" name="התראות" value={pushOn() ? 'פועלות' : 'כבויות'} />
}

export function PushPage() {
  const { view } = useSession()
  const { on, busy, blocked, error, details, enable, disable, choose } = usePush()
  const kinds = chosenKinds()
  if (needsInstall) return <p>{INSTALL}</p>
  if (!canPush) return <p>הדפדפן הזה לא תומך בהתראות. אם פתחתם את האתר מתוך וואטסאפ או אפליקציה אחרת, פתחו אותו בדפדפן הרגיל.</p>
  const about: Record<Kind, [string, string]> = {
    messages: ['הודעות', view === 'teacher' ? 'הצ׳אט הכיתתי, הודעות פרטיות ובקשות הצטרפות' : view === 'site' ? 'פניות על האתר, והצ׳אטים ובקשות ההצטרפות בכיתות' : 'הצ׳אט הכיתתי, הודעות מהמורה ותשובות מצוות האתר'],
    tasks: ['מטלות ומבחנים', view === 'student' ? 'כשנפתחים, לפני שנגמר הזמן, וכשהמורה עונה לבקשה לתקן' : 'תשובות לא נכונות במטלות ובקשות לתקן'],
  }
  return (
    <>
      <div className="card">
        <p>{on ? 'ההתראות פועלות במכשיר הזה, גם כשהאתר סגור.' : 'אפשר לקבל התראה במכשיר הזה כשיש משהו חדש, גם כשהאתר סגור.'}</p>
        {error && (
          <p className="feedback wrong" role="alert">
            {error}
          </p>
        )}
        {details && <Details text={details} />}
        {!blocked && (
          <button type="button" className={on ? 'button' : 'button primary'} disabled={busy} onClick={on ? disable : enable}>
            {on ? 'כיבוי ההתראות' : 'הפעלת התראות'}
          </button>
        )}
      </div>
      {on && (
        <>
          <h2 className="menu-group">על מה להודיע</h2>
          <ul className="list">
            {KINDS.map((k) => (
              <li key={k}>
                <label className="menu-pick push-kind">
                  <span className="menu-name">
                    {about[k][0]}
                    <small>{about[k][1]}</small>
                  </span>
                  <input type="checkbox" checked={kinds.includes(k)} disabled={busy} onChange={(e) => choose(e.target.checked ? [...kinds, k] : kinds.filter((o) => o !== k))} />
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/** ההצעה במסך הבית, פעם אחת בכל מכשיר. הדפדפן מרשה לבקש הרשאה רק אחרי לחיצה */
export function PushOffer() {
  const [open, setOpen] = useState(shouldOffer)
  const { on, busy, blocked, error, details, enable } = usePush()
  if (!open || on) return null
  const close = () => {
    stopOffering()
    setOpen(false)
  }
  return (
    <section className="card push-offer">
      <h2>לקבל התראות מהאתר?</h2>
      <p>{needsInstall ? INSTALL : 'על הודעות, מטלות ומבחנים, גם כשהאתר סגור. אפשר לשנות בכל רגע בהגדרות.'}</p>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      {details && <Details text={details} />}
      <div className="actions">
        {!needsInstall && !blocked && (
          <button type="button" className="button primary" disabled={busy} onClick={enable}>
            הפעלת התראות
          </button>
        )}
        <button type="button" className="button" onClick={close}>
          {needsInstall ? 'הבנתי' : 'לא עכשיו'}
        </button>
      </div>
    </section>
  )
}
