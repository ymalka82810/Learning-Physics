import { deleteField, doc, updateDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { topics } from '../../content/topics'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import type { Subtopic } from '../questions/types'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'
import type { Role } from '../shared/types'
import { addDays, dayOf, firstPlan, showDay, type StudyPlan } from '../study/plan'
import { useClassPlan } from '../study/useStudyPlan'
import { loadClasses, type ClassInfo } from './data'
import { useLoaded } from './useLoaded'

/** המנהל קובע אילו נושאים הכיתה כבר למדה, ומתי ייפתחו הבאים. */
export function StudyPlanTab({ role }: { role: Role }) {
  const { data, error } = useLoaded(() => loadClasses(role))
  const [chosen, setChosen] = useState('')
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  const current = data.find((c) => c.id === chosen) ?? data[0]
  if (!current)
    return (
      <p>
        קודם <a href="#/admin/classes">פותחים כיתה</a>, ואז קובעים לה ציר לימוד.
      </p>
    )
  return (
    <>
      {data.length > 1 && (
        <Picker label="כיתה" value={current.id} options={data.map((c) => ({ value: c.id, name: c.name }))} onChange={setChosen} />
      )}
      <PlanEditor key={current.id} info={current} />
    </>
  )
}

function PlanEditor({ info }: { info: ClassInfo }) {
  const plan = useClassPlan(info.id)
  const [error, setError] = useState<string | null>(null)
  if (plan === undefined) return <Loading />

  // כל שינוי נשמר מיד, ורק השדה שהשתנה, כדי ששני מנהלים לא ידרסו זה את זה
  function save(change: Record<string, unknown>) {
    setError(null)
    updateDoc(doc(db, 'classes', info.id), change).catch((e) => setError(`השינוי לא נשמר. ${errorText(e) ?? ''}`))
  }
  const turn = (on: boolean) => save(on && !plan ? { plan: firstPlan(dayOf()) } : { 'plan.on': on })
  /** null סוגר */
  const open = (subtopics: Subtopic[], day: string | null) =>
    save(Object.fromEntries(subtopics.map((s) => [`plan.opens.${s.id}`, day ?? deleteField()])))

  const on = plan?.on ?? false
  return (
    <>
      <div className="tabs" role="group" aria-label={`מה פתוח בתרגול של ${info.name}`}>
        <button aria-pressed={!on} onClick={() => on && turn(false)}>
          הכול פתוח
        </button>
        <button aria-pressed={on} onClick={() => !on && turn(true)}>
          לפי ציר לימוד
        </button>
      </div>
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <p className="muted">
        {on
          ? 'רק מה שפתוח כאן מופיע בתרגול ובחזרה היומית של הכיתה. כל שינוי נשמר מיד.'
          : 'כל הנושאים פתוחים לכיתה בתרגול ובחזרה היומית. בציר לימוד אפשר לסגור מה שעוד לא למדתם, או לקבוע מתי ייפתח.'}
      </p>
      {plan && on && topics.map((topic) => {
        const ready = topic.subtopics.filter((s) => s.templates.length > 0)
        return (
          <section key={topic.id}>
            <h2>{topic.title}</h2>
            <div className="actions">
              <button className="button small" onClick={() => open(ready, dayOf())}>
                לפתוח הכול
              </button>
              <button className="button small" onClick={() => open(ready, null)}>
                לסגור הכול
              </button>
            </div>
            <ul className="list">
              {ready.map((s) => (
                <PlanRow key={s.id} subtopic={s} plan={plan} onOpen={(day) => open([s], day)} />
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}

type State = 'open' | 'date' | 'closed'
const STATES: { value: State; name: string }[] = [
  { value: 'open', name: 'פתוח' },
  { value: 'date', name: 'ייפתח בתאריך' },
  { value: 'closed', name: 'סגור' },
]

function PlanRow({ subtopic, plan, onOpen }: { subtopic: Subtopic; plan: StudyPlan; onOpen: (day: string | null) => void }) {
  const today = dayOf()
  const day = plan.opens[subtopic.id]
  const state: State = !day ? 'closed' : day <= today ? 'open' : 'date'
  return (
    <li className="topic">
      <div className="row">
        <span>
          <strong>{subtopic.title}</strong>
          {state === 'date' && <small>ייפתח ב־{showDay(day!)}</small>}
        </span>
        <Picker
          bare
          label={subtopic.title}
          value={state}
          options={STATES}
          onChange={(next) => next !== state && onOpen(next === 'open' ? today : next === 'closed' ? null : addDays(today, 7))}
        />
      </div>
      {state === 'date' && <DayField label={`מתי ייפתח: ${subtopic.title}`} day={day!} min={addDays(today, 1)} onChange={onOpen} />}
    </li>
  )
}

/** תאריך עתידי. נשמר רק כשהוא שלם, ולא באמצע ההקלדה */
function DayField({ label, day, min, onChange }: { label: string; day: string; min: string; onChange: (day: string) => void }) {
  const [text, setText] = useState(day)
  useEffect(() => setText(day), [day])
  return (
    <input
      type="date"
      style={{ marginTop: 10 }}
      aria-label={label}
      value={text}
      min={min}
      max={addDays(min, 730)}
      onChange={(e) => {
        setText(e.target.value)
        if (e.target.value && e.target.checkValidity()) onChange(e.target.value)
      }}
    />
  )
}
