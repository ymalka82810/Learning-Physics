import { useEffect, useState } from 'react'
import { topics } from '../../content/topics'
import type { ClassInfo } from '../admin/data'
import { Picker } from '../play/Picker'
import { Formula } from '../questions/Formula'
import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty } from '../questions/types'
import { errorText } from '../shared/errors'
import { PageHead } from '../shared/PageHead'
import { go } from '../shared/router'
import { dayOf, playable, showDay } from '../study/plan'
import { giveTask } from './data'
import { giveExam } from './examData'
import { MINUTES } from './exams'
import { TaskImage } from './TaskImage'
import { HOW, OwnForm, type How } from './OwnForm'
import { drawItems, labelOf, MAX_ITEMS, questionOf, type Item } from './tasks'

interface Draft {
  title: string
  /** יום ושעת סיום. יום ריק: בלי הגבלת זמן */
  day: string
  time: string
  items: Item[]
  /** חסר בטיוטה שנשמרה לפני שהיו המתגים, ואז פתוח */
  noHints?: boolean
  noFormulas?: boolean
  /** במבחן: כמה דקות, ומתי אפשר להתחיל */
  minutes?: number
  opensDay?: string
  opensTime?: string
}

export const draftKey = (classId: string, exam: boolean) => `${exam ? 'exam' : 'task'}-draft/${classId}`
/** במבחן הרמזים והנוסחאות כבויים, עד שהמורה מדליק */
export const emptyDraft = (exam: boolean): Draft => ({ title: '', day: '', time: '20:00', items: [], ...(exam && { noHints: true, noFormulas: true, minutes: 45 }) })

const moment = (day: string | undefined, time: string | undefined, or: string) => (day ? new Date(`${day}T${time || or}`) : null)

/** המורה מרכיב מטלה או מבחן: מוסיף שאלות, ושולח לכיתה אחת או לכמה. מה שהוכן נשמר בלשונית עד השליחה. */
export function NewTask({ info, classes, exam = false }: { info: ClassInfo; classes: ClassInfo[]; exam?: boolean }) {
  const key = draftKey(info.id, exam)
  const word = exam ? 'מבחן' : 'מטלה'
  const back = `tasks/class/${info.id}${exam ? '/exams' : ''}`
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = sessionStorage.getItem(key)
    return saved ? (JSON.parse(saved) as Draft) : emptyDraft(exam)
  })
  const [to, setTo] = useState([info.id])
  /** איזה טופס פתוח. מספר הוא שאלה שעורכים */
  const [adding, setAdding] = useState<'own' | 'site' | number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!busy) sessionStorage.setItem(key, JSON.stringify(draft))
  }, [key, draft, busy])

  const { items } = draft
  const today = dayOf()
  const add = (more: Item[]) => {
    setDraft({ ...draft, items: [...items, ...more].slice(0, MAX_ITEMS) })
    setAdding(null)
  }
  const due = moment(draft.day, draft.time, '23:59')
  const opens = exam ? moment(draft.opensDay, draft.opensTime, '00:00') : null
  const edited = typeof adding === 'number' ? items[adding] : undefined

  async function send() {
    // נבדק כאן ולא בכפתור, כי הזמן עובר גם כשהמסך פתוח
    if (due && due.getTime() <= Date.now()) return setError('שעת הסיום כבר עברה. בחרו שעה מאוחרת יותר.')
    if (due && opens && opens >= due) return setError('מועד הפתיחה צריך להיות לפני מועד הנעילה.')
    setBusy(true)
    setError(null)
    try {
      const data = { title: draft.title.trim() || `${word} ${showDay(today)}`, items, due, ...(draft.noHints && { noHints: true as const }), ...(draft.noFormulas && { noFormulas: true as const }) }
      if (exam) await giveExam(to, { ...data, opens, minutes: draft.minutes ?? 45 })
      else await giveTask(to, data)
      sessionStorage.removeItem(key)
      go(back)
    } catch (e) {
      setError(`לא נשלח. ${errorText(e) ?? ''}`)
      setBusy(false)
    }
  }

  return (
    <>
      <PageHead to={back} place={exam ? 'כל המבחנים' : 'כל המטלות'} title={exam ? 'מבחן חדש' : 'מטלה חדשה'} />
      {items.length > 0 && (
        <ol className="list">
          {items.map((item, i) => (
            <li key={i} className="topic">
              <ItemText item={item} number={i + 1} />
              <div className="actions">
                {item.kind === 'own' && (
                  <button className="button small" onClick={() => setAdding(i)}>
                    עריכה
                  </button>
                )}
                <button
                  className="button small"
                  onClick={() => {
                    setDraft({ ...draft, items: items.filter((_, j) => j !== i) })
                    setAdding(null)
                  }}
                >
                  להסיר
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {adding === 'own' && <OwnForm onSave={(item) => add([item])} onCancel={() => setAdding(null)} />}
      {edited?.kind === 'own' && (
        <OwnForm
          key={adding}
          initial={edited}
          onCancel={() => setAdding(null)}
          onSave={(item) => {
            setDraft({ ...draft, items: items.map((old, i) => (i === adding ? item : old)) })
            setAdding(null)
          }}
        />
      )}
      {adding === 'site' && <SiteForm items={items} onSave={add} onCancel={() => setAdding(null)} />}
      {adding === null && (
        <>
          {items.length === 0 && <p>מוסיפים שאלות, ושולחים לכיתה. את התשובות האתר מחשב ובודק לבד.</p>}
          {items.length < MAX_ITEMS && (
            <div className="actions add-question">
              <button className="button" onClick={() => setAdding('own')}>
                + לכתוב שאלה
              </button>
              <button className="button" onClick={() => setAdding('site')}>
                + שאלות מהאתר
              </button>
            </div>
          )}
          {items.length > 0 && (
            <section className="card">
              <label>
                שם ה{word} (לא חובה)
                <input maxLength={80} value={draft.title} placeholder={`${word} ${showDay(today)}`} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </label>
              {exam && (
                <>
                  <Picker
                    label="כמה זמן למבחן"
                    value={String(draft.minutes ?? 45)}
                    options={MINUTES.map((m) => ({ value: String(m), name: `${m} דקות` }))}
                    onChange={(m) => setDraft({ ...draft, minutes: Number(m) })}
                  />
                  <div className="due">
                    <label>
                      נפתח ביום (לא חובה)
                      <input type="date" min={today} value={draft.opensDay ?? ''} onChange={(e) => setDraft({ ...draft, opensDay: e.target.value })} />
                    </label>
                    <label>
                      בשעה
                      <input type="time" disabled={!draft.opensDay} value={draft.opensTime ?? ''} onChange={(e) => setDraft({ ...draft, opensTime: e.target.value })} />
                    </label>
                  </div>
                </>
              )}
              <div className="due">
                <label>
                  {exam ? 'ננעל ביום (לא חובה)' : 'להגיש עד (לא חובה)'}
                  <input type="date" min={today} value={draft.day} onChange={(e) => setDraft({ ...draft, day: e.target.value })} />
                </label>
                <label>
                  בשעה
                  <input type="time" disabled={!draft.day} value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />
                </label>
              </div>
              <p className="muted">
                {exam
                  ? `כל תלמיד עונה פעם אחת, והזמן רץ מרגע שלחץ להתחיל. ${due ? 'התשובות הנכונות מוצגות אחרי מועד הנעילה.' : 'בלי מועד נעילה התשובות הנכונות מוצגות מיד בסיום.'}`
                  : due
                    ? 'אחרי השעה הזאת המטלה ננעלת. מי שלא הגיש מקבל התראה באתר יממה, 3 שעות וחצי שעה לפני.'
                    : 'בלי תאריך המטלה נשארת פתוחה.'}
              </p>
              <div>
                <label className="check">
                  <input type="checkbox" checked={!draft.noHints} onChange={(e) => setDraft({ ...draft, noHints: !e.target.checked })} />
                  לאפשר רמזים
                </label>
              </div>
              <div>
                <label className="check">
                  <input type="checkbox" checked={!draft.noFormulas} onChange={(e) => setDraft({ ...draft, noFormulas: !e.target.checked })} />
                  לאפשר נוסחאות
                </label>
              </div>
              {classes.length > 1 && (
                <fieldset className="classes">
                  <legend>לאילו כיתות לשלוח</legend>
                  {classes.map((c) => (
                    <label key={c.id} className="check">
                      <input type="checkbox" checked={to.includes(c.id)} onChange={(e) => setTo(e.target.checked ? [...to, c.id] : to.filter((id) => id !== c.id))} />
                      {c.name}
                    </label>
                  ))}
                </fieldset>
              )}
              {error && (
                <p className="feedback wrong" role="alert">
                  {error}
                </p>
              )}
              <button className="button primary" disabled={busy || to.length === 0} onClick={() => void send()}>
                {busy ? 'שולחים…' : to.length === 1 ? `לשלוח ל${classes.find((c) => c.id === to[0])?.name ?? info.name}` : `לשלוח ל־${to.length} כיתות`}
              </button>
            </section>
          )}
        </>
      )}
    </>
  )
}

/** שאלה כמו שהיא במטלה, עם התשובה. למורה בלבד */
export function ItemText({ item, number }: { item: Item; number: number }) {
  const question = questionOf(item)
  if (!question) return <span>{number}. שאלה שהוסרה מהאתר</span>
  return (
    <div className="item-text">
      <span>
        {number}. {question.text}
      </span>
      {question.image && <TaskImage id={question.image} />}
      {question.math && (
        <span className="givens" dir="ltr">
          {question.math.map((math) => (
            <Formula key={math} math={math} />
          ))}
        </span>
      )}
      {question.choices ? (
        <small>
          אמריקאית:{' '}
          {question.choices.map((c, i) => (
            <span key={c.value}>
              {i > 0 && ', '}
              {c.value === question.answer ? <b>{c.label} ✓</b> : c.label}
            </span>
          ))}
        </small>
      ) : (
        <small>התשובה: {labelOf(question, question.answer)}</small>
      )}
    </div>
  )
}

const COUNTS = ['1', '2', '3', '5', '10'].map((n) => ({ value: n, name: n }))

function SiteForm({ items, onSave, onCancel }: { items: Item[]; onSave: (items: Item[]) => void; onCancel: () => void }) {
  const [subtopicId, setSubtopicId] = useState(playable[0]!.id)
  const [level, setLevel] = useState<Difficulty | 'mixed'>('mixed')
  const [count, setCount] = useState('3')
  const [how, setHow] = useState<How>('type')
  const subtopic = playable.find((s) => s.id === subtopicId)!
  const levels = DIFFICULTIES.filter((d) => subtopic.templates.some((t) => t.difficulty === d))
  const chosen = level === 'mixed' || levels.includes(level) ? level : 'mixed'
  return (
    <section className="card task-form">
      <h2>שאלות מהאתר</h2>
      <Picker
        label="נושא"
        value={subtopicId}
        options={topics.flatMap((t) => t.subtopics.filter((s) => s.templates.length > 0).map((s) => ({ value: s.id, name: s.title, group: t.title })))}
        onChange={setSubtopicId}
      />
      <Picker
        label="רמה"
        value={chosen}
        options={[{ value: 'mixed' as const, name: 'מעורב, מהקלה לקשה' }, ...levels.map((d) => ({ value: d, name: DIFFICULTY_NAMES[d] }))]}
        onChange={setLevel}
      />
      <Picker label="כמה שאלות" value={count} options={COUNTS} onChange={setCount} />
      <Picker label="איך עונים?" value={how} options={[...HOW]} onChange={setHow} />
      <div className="actions">
        <button type="button" className="button primary" onClick={() => onSave(drawItems(subtopic, chosen, Number(count), items, how === 'american'))}>
          להוסיף למטלה
        </button>
        <button type="button" className="button" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </section>
  )
}
