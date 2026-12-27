import { useState } from 'react'
import { approveAll, approveRequest, rejectRequest, useRequests } from '../account/requests'
import { Confirm } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import type { JoinRequest } from '../shared/types'
import { FoldArrow } from '../shared/FoldArrow'

/** מי שפתח את קישור ההזמנה של הכיתה ומחכה לאישור, ומי שנדחה. */
export function JoinRequests({ classId, onApproved }: { classId: string; onApproved: () => void }) {
  const mine = useRequests().filter((r) => r.classId === classId)
  const [error, setError] = useState<string | null>(null)
  const waiting = mine.filter((r) => r.status === 'waiting')
  const rejected = mine.filter((r) => r.status === 'rejected')
  const [all, setAll] = useState<number | null>(null)
  if (mine.length === 0 && !error && all === null) return null

  async function run(action: () => Promise<void>) {
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(errorText(e))
    }
  }
  const approve = (r: JoinRequest) => run(() => approveRequest(r).then(onApproved))
  // רשימת התלמידים נטענת מחדש פעם אחת, בסוף, ולא אחרי כל אישור
  async function approveEveryone() {
    setAll(waiting.length)
    await run(() => approveAll(waiting).finally(onApproved))
    setAll(null)
  }

  return (
    <>
      {waiting.length > 0 && <h2>מבקשים להצטרף ({waiting.length})</h2>}
      {error && <p className="feedback wrong">{error}</p>}
      {all !== null && <p role="status">מאשרים {all} בקשות…</p>}
      {all === null && waiting.length > 1 && (
        <Confirm label="לאשר את כולם" className="button" title={`לאשר את כל ${waiting.length} המבקשים?`} action="כן, לאשר" onConfirm={async () => void approveEveryone()}>
          <p>כדאי לעבור קודם על השמות: מי שיאושר יראה את הכיתה והצ'אט שלה.</p>
        </Confirm>
      )}
      {waiting.map((r) => (
        <div key={r.uid} className="card">
          <Who request={r} />
          <div className="actions">
            <button className="button primary" disabled={all !== null} onClick={() => approve(r)}>
              אישור
            </button>
            <Confirm label="דחייה" className="button quiet danger" title={`לדחות את ${r.name}?`} action="כן, לדחות" onConfirm={() => run(() => rejectRequest(r))}>
              <p>הכיתה לא תיפתח בפניו. אפשר לאשר אחר כך מרשימת הנדחים.</p>
            </Confirm>
          </div>
        </div>
      ))}
      {rejected.length > 0 && (
        <details>
          <summary>נדחו ({rejected.length})<FoldArrow /></summary>
          <ul className="list">
            {rejected.map((r) => (
              <li key={r.uid} className="row">
                <Who request={r} />
                <button className="button small" disabled={all !== null} onClick={() => approve(r)}>
                  לאשר בכל זאת
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

function Who({ request }: { request: JoinRequest }) {
  return (
    <span>
      <strong>{request.name}</strong>
      <small dir="ltr" style={{ display: 'block', textAlign: 'right' }}>
        {request.email}
      </small>
    </span>
  )
}
