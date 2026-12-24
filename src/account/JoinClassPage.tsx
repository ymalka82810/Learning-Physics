import { useEffect, useRef, useState } from 'react'
import { MenuRow } from '../me/Rows'
import { Loading } from '../nerdy/Loading'
import { errorText } from '../shared/errors'
import { go } from '../shared/router'
import { askToJoin, cancelRequest, useMyRequest } from './requests'
import { useSession } from './session'

/** invite הוא הקוד שהגיע בקישור הזמנה. איתו הבקשה נשלחת לבד. */
export function JoinClassPage({ invite }: { invite?: string }) {
  const { profile } = useSession()
  return (
    <>
      <h1>שלום, {profile.name.split(' ')[0]}</h1>
      <JoinStatus key={invite} invite={invite} />
      <ul className="list">
        <MenuRow href="#/messages/site" icon="weak" name="פנייה לצוות האתר" />
        <MenuRow href={`#/try${invite ? `/${invite}` : ''}`} icon="apple" name="לנסות את השלב הראשון" />
        <MenuRow href="#/me/settings" icon="person" name="הגדרות וחשבון" />
      </ul>
    </>
  )
}

/** איפה עומדת ההצטרפות לכיתה. כשהמנהל מאשר, האתר נפתח לבד. */
export function JoinStatus({ invite }: { invite?: string }) {
  const { user, profile, actualRole } = useSession()
  const request = useMyRequest(user.uid)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const sent = useRef(false)

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(errorText(e))
    }
    setBusy(false)
  }

  // מי שכבר מחכה ונכנס בלי הקישור, נבדק לפי הקישור שדרכו ביקש
  const code = invite ?? (request?.status === 'waiting' ? request.code : undefined)

  async function ask() {
    const result = await askToJoin(user.uid, profile, actualRole, code!)
    // קישור שבוטל מוצג כשגיאה רק למי שפתח אותו עכשיו, ולא למי שכבר מחכה
    if (result === 'invalid' && invite) setError('הקישור הזה כבר לא פעיל. בקשו מהמורה קישור חדש.')
    else if (result === 'joined') go('')
  }

  const loaded = request !== undefined
  // פעם אחת, כשמגיעים מקישור הזמנה או כשכבר מחכים, כי אולי הכניסה נפתחה בינתיים. אחרי ביטול או אישור לא שולחים שוב לבד
  useEffect(() => {
    if (!code || !loaded || sent.current) return
    sent.current = true
    void run(ask)
  }, [code, loaded])

  if (!loaded || busy) return <Loading />
  return (
    <div className="card">
      {request?.status === 'waiting' ? (
        <>
          <h2>הבקשה נשלחה</h2>
          <p>מחכים שהמורה של הכיתה ״{request.className}״ יאשר אתכם. אין צורך לעשות כלום: אחרי האישור האתר ייפתח.</p>
          <button className="button quiet" onClick={() => run(() => cancelRequest(user.uid))}>
            ביטול הבקשה
          </button>
        </>
      ) : request?.status === 'rejected' ? (
        <p>הבקשה להצטרף לכיתה ״{request.className}״ לא אושרה. אם זו טעות, דברו עם המורה.</p>
      ) : invite ? (
        <button className="button primary" onClick={() => run(ask)}>
          הצטרפות לכיתה
        </button>
      ) : (
        <p>כדי להצטרף לכיתה, פותחים את קישור ההזמנה שקיבלתם מהמורה.</p>
      )}
      <p className="muted">המורה של הכיתה יראה את ההתקדמות והתשובות שלכם, מתי תרגלתם וכמה זמן.</p>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
