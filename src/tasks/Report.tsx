import { useState } from 'react'
import { errorText } from '../shared/errors'
import { Say } from './chain/ui'
import { replyToAsk } from './data'
import { canAnswer, isAsking, slotScore } from './grade'
import type { Verdict } from './marking'
import { NoteText } from './NoteField'
import { placeName } from './parts'
import { slotLabel, slotsOf, type Slot } from './slots'
import type { Item, Task, Work } from './tasks'
import './section.css'

export interface Checked {
  value: number | undefined
  /** תשובות קודמות שלא היו נכונות, במטלה */
  earlier?: string[]
  verdict: Verdict | undefined
  points: number | undefined
  byHand: boolean
}

/** כל התשובות של תלמיד אחד: מה ענה, למה זה התקבל או לא, וכפתור לשנות את הניקוד */
export function StudentAnswers({ items, check, onMark, note }: { /** ההסבר שהתלמיד כתב בסעיף */ note?: (at: number) => string | undefined; items: Item[]; check: (slot: Slot) => Checked; onMark: (slot: Slot, points: number) => Promise<unknown> }) {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  async function mark(slot: Slot, points: number) {
    setBusy(true)
    setError(null)
    try {
      await onMark(slot, points)
    } catch (e) {
      setError(`הניקוד לא נשמר. ${errorText(e) ?? ''}`)
    }
    setBusy(false)
  }
  return (
    <>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <ul className="report">
        {items.map((_, i) => (
          <li key={i}>
            <strong>{placeName(items, i)}</strong>
            {note && <NoteText text={note(i) ?? ''} />}
            {slotsOf(items, i).map((slot) => {
              const { value, verdict, points, byHand, earlier = [] } = check(slot)
              const full = points === 1
              const label = value === undefined ? null : Number.isNaN(value) ? '' : slotLabel(slot, value)
              return (
                <div key={slot.id} className="line">
                  <div>
                    {slot.label && !slot.choices?.some((c) => Number.isNaN(Number(c.label))) && (
                      <>
                        <Say text={slot.label} />:{' '}
                      </>
                    )}
                    {label === null ? 'בלי תשובה' : <b><Say own text={label} /></b>}
                    {verdict && (
                      <small>
                        <Say text={verdict.teacher} />
                      </small>
                    )}
                    {value !== undefined && !full && (
                      <small>
                        הנכון: <Say own text={slotLabel(slot, slot.value)} />
                      </small>
                    )}
                    {earlier.length > 0 && (
                      <small>
                        לפני כן: <Say own text={earlier.join(' , ')} />
                      </small>
                    )}
                    {byHand && <small>הניקוד נקבע ביד.</small>}
                  </div>
                  <button type="button" className="button small" aria-pressed={full} disabled={busy} onClick={() => void mark(slot, full ? 0 : 1)}>
                    {full ? '✓ ניקוד מלא' : points ? 'לתת ניקוד מלא' : 'לתת ניקוד'}
                  </button>
                </div>
              )
            })}
          </li>
        ))}
      </ul>
    </>
  )
}

/** בקשות של תלמידים לחזור ולתקן */
export function Requests({ classId, tasks, students, work }: { classId: string; tasks: Task[]; students: { uid: string; name: string }[]; work: Record<string, Record<string, Work>> }) {
  const [error, setError] = useState<string | null>(null)
  const all = students.flatMap((student) => tasks.flatMap((task) => {
    const mine = work[student.uid]?.[task.id]
    return mine && isAsking(mine) ? [{ student, task, mine }] : []
  }))
  if (!all.length) return null
  const answer = (uid: string, task: Task, mine: Work, ok: boolean) => {
    setError(null)
    replyToAsk(classId, uid, task.id, mine, ok).catch((e) => setError(`לא נשמר. ${errorText(e) ?? ''}`))
  }
  return (
    <section className="card">
      <h2>בקשות לתקן</h2>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <ul className="report">
        {all.map(({ student, task, mine }) => (
          <li key={`${student.uid}/${task.id}`}>
            <strong>{student.name}</strong>
            <small>
              {task.title}. רוצה לתקן:{' '}
              {task.items.flatMap((_, i) => (slotsOf(task.items, i).some((s) => (slotScore(task, mine, s) ?? 1) < 1 && !canAnswer(task, mine, s)) ? [placeName(task.items, i)] : [])).join('; ')}
            </small>
            <div className="actions">
              <button type="button" className="button small primary" onClick={() => answer(student.uid, task, mine, true)}>
                לאשר
              </button>
              <button type="button" className="button small" onClick={() => answer(student.uid, task, mine, false)}>
                לא הפעם
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
