import { useState } from 'react'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { Confirm } from '../shared/Confirm'
import { go } from '../shared/router'
import { deleteClass } from './deleteClass'
import { loadManagers, replaceCode, setManager, type ClassInfo } from './data'
import { useLoaded } from './useLoaded'

/** למנהל הראשי בלבד: קישור ההזמנה, ומי מנהל את הכיתה. after: לאן עוברים אחרי מחיקת הכיתה */
export function ClassSettings({ info, onReplace, after = 'class' }: { info: ClassInfo; onReplace: (action: () => Promise<void>) => Promise<void>; after?: string }) {
  return (
    <>
      <Invite info={info} onReplace={() => onReplace(() => replaceCode(info))} />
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
            <p className="muted">מי שלא ברשימה צריך להיכנס פעם אחת לאתר עם גוגל, ואז יופיע כאן.</p>
          </div>
        </>
      )}
    </>
  )
}
