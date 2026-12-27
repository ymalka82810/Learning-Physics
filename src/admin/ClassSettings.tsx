import { useState } from 'react'
import { useSession } from '../account/session'
import { Confirm } from '../shared/Confirm'
import { go } from '../shared/router'
import { deleteClass } from './deleteClass'
import { replaceCode, type ClassInfo } from './data'

/** למורה הכיתה: קישור ההזמנה ומחיקת הכיתה */
export function ClassSettings({ info, onReplace }: { info: ClassInfo; onReplace: (action: () => Promise<void>) => Promise<void> }) {
  return (
    <>
      <Invite info={info} onReplace={() => onReplace(() => replaceCode(info))} />
      <Delete info={info} />
    </>
  )
}

function Delete({ info }: { info: ClassInfo }) {
  const { user } = useSession()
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
            await deleteClass(user.uid, info.id)
            go('class')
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
        <p className="muted">מי שפותח את הקישור מבקש להצטרף, ונכנס לכיתה רק אחרי אישור בעמוד ״תלמידים״.</p>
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
