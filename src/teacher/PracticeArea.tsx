import { deleteField } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { topics } from '../../content/topics'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { Confirm, Warning } from '../shared/Confirm'
import type { Subtopic } from '../questions/types'
import type { ClassInfo } from '../admin/data'
import { addDays, dailyShown, dayOf, firstOpens, showDay, type StudyPlan } from '../study/plan'
import { useClassPlan } from '../study/useStudyPlan'
import { TeacherArea } from './TeacherArea'
import { usePlanSaver } from './usePlanSaver'

const MODES = [
  { value: 'all', name: 'הכול פתוח' },
  { value: 'plan', name: 'לפי ציר לימוד' },
] as const

const DAILY = [
  { value: 'on', name: 'פעילה' },
  { value: 'off', name: 'כבויה' },
] as const

/** אזור התרגול של המורה: האם יש חזרה יומית, אילו נושאים פתוחים, ומתי ייפתחו הבאים. */
export function PracticeArea() {
  return (
    <TeacherArea title="תרגול">
      {(info) => <Plan key={info.id} info={info} />}
    </TeacherArea>
  )
}

function Plan({ info }: { info: ClassInfo }) {
  const plan = useClassPlan(info.id)
  const { error, save } = usePlanSaver(info.id)
  /** מעבר לציר לימוד מסתיר נושאים, ולכן שואלים קודם */
  const [narrowing, setNarrowing] = useState(false)
  if (plan === undefined) return <Loading />

  const turn = (on: boolean) => save({ 'plan.on': on, ...(on && !plan?.opens && { 'plan.opens': firstOpens(dayOf()) }) })
  /** null סוגר */
  const open = (subtopics: Subtopic[], day: string | null) =>
    save(Object.fromEntries(subtopics.map((s) => [`plan.opens.${s.id}`, day ?? deleteField()])))

  const on = plan?.on ?? false
  return (
    <>
      <Picker label="חזרה יומית" value={dailyShown(plan) ? 'on' : 'off'} options={[...DAILY]} onChange={(next) => save({ 'plan.daily': next === 'on' })} />
      <Picker label="מה פתוח בתרגול" value={on ? 'plan' : 'all'} options={[...MODES]} onChange={(mode) => (mode === 'plan') !== on && (mode === 'plan' ? setNarrowing(true) : turn(false))} />
      {narrowing && (
        <Warning title="לעבור לציר לימוד?" action="כן, לעבור" onConfirm={async () => turn(true)} onClose={() => setNarrowing(false)}>
          <p>נושאים שלא פתוחים בציר ייעלמו מיד מהתרגול של תלמידי {info.name}. ההתקדמות שלהם בהם נשמרת.</p>
        </Warning>
      )}
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <p className="muted">
        {on
          ? 'התלמידים רואים רק מה שפתוח כאן. נושא סגור, או כזה שייפתח בתאריך, לא מופיע אצלם בכלל. כל שינוי נשמר מיד.'
          : 'כל הנושאים פתוחים לכיתה הזאת. בציר לימוד אפשר לסגור מה שעוד לא למדתם, או לקבוע מתי ייפתח.'}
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
              <Confirm label="לסגור הכול" className="button small" title={`לסגור את כל הנושאים ב״${topic.title}״?`} action="כן, לסגור" onConfirm={async () => open(ready, null)}>
                <p>הם ייעלמו מיד מהתרגול של תלמידי {info.name}, והתאריכים שקבעתם להם יימחקו. ההתקדמות של התלמידים נשמרת.</p>
              </Confirm>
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
  const day = plan.opens?.[subtopic.id]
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
