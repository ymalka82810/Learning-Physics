import { useEffect, useState } from 'react'
import { useSession } from '../account/session'
import { useClassIds } from '../chat/unread'
import { Icon } from '../me/Rows'
import { teaches } from '../tasks/data'
import { needsInstall, pushAvailable, pushOn, refreshPush, turnOff, turnOn } from './push'

/** הכיתות שהמשתמש מלמד, ולכן מקבל עליהן הודעות על טעויות */
function useTeaching() {
  const session = useSession()
  return useClassIds(session).filter((id) => teaches(session, id))
}

/** מופעל פעם אחת, כל עוד מחוברים */
export function usePushRefresh() {
  const teaching = useTeaching()
  useEffect(() => {
    void refreshPush(teaching)
  }, [teaching.join()])
}

/** השורה בהגדרות. מוסתרת כשאין התראות */
export function PushRow() {
  const teaching = useTeaching()
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    void pushOn().then(setOn)
  }, [])
  const install = needsInstall()
  if (!pushAvailable() && !install) return null

  async function toggle() {
    setBusy(true)
    setError('')
    try {
      if (on) {
        await turnOff()
        setOn(false)
      } else if (await turnOn(teaching)) setOn(true)
      else setError('ההתראות חסומות. אפשר להרשות אותן בהגדרות הדפדפן.')
    } catch (e) {
      console.warn('push', e)
      setError('זה לא הצליח. נסו שוב.')
    }
    setBusy(false)
  }

  return (
    <>
      <h2 className="menu-group">התראות</h2>
      <ul className="list">
        <li className="menu-pick">
          <Icon name="messages" />
          <span className="menu-name">
            התראות לטלפון
            <small>
              {error ||
                (install
                  ? 'באייפון: בדפדפן לוחצים על שיתוף, ״הוספה למסך הבית״, ופותחים משם'
                  : teaching.length > 0
                    ? 'כשתלמיד עונה לא נכון במטלה'
                    : 'לפני שנגמר הזמן להגיש מטלה')}
            </small>
          </span>
          {!install && (
            <button type="button" className="button small" disabled={busy} onClick={toggle}>
              {on ? 'כיבוי' : 'הפעלה'}
            </button>
          )}
        </li>
      </ul>
    </>
  )
}
