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
import { SceneView } from '../engine/SceneView'
import { giveTask } from './data'
import { giveExam } from './examData'
import { MINUTES } from './exams'
import { TaskImage } from './TaskImage'
import { HOW, OwnForm, type How } from './OwnForm'
import { isPart, numberOf, relink, sourcesBefore } from './parts'
import { countQuestions, drawItems, labelOf, MAX_ITEMS, questionOf, type Item } from './tasks'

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

/** טיוטה אחת לכל סוג, ולא לכל כיתה: כך מטלה ששוכפלה אפשר לשלוח גם אחרי שמחליפים כיתה */
export const draftKey = (exam: boolean) => (exam ? 'exam-draft' : 'task-draft')
/** במבחן הרמזים והנוסחאות כבויים, עד שהמורה מדליק */
export const emptyDraft = (exam: boolean): Draft => ({ title: '', day: '', time: '20:00', items: [], ...(exam && { noHints: true, noFormulas: true, minutes: 45 }) })

const moment = (day: string | undefined, time: string | undefined, or: string) => (day ? new Date(`${day}T${time || or}`) : null)

/** המורה מרכיב מטלה או מבחן: מוסיף שאלות, ושולח לכיתה שכתובה בראש המסך. מה שהוכן נשמר בלשונית עד השליחה. */
export function NewTask({ info, exam = false }: { info: ClassInfo; exam?: boolean }) {
  const key = draftKey(exam)
  const word = exam ? 'מבחן' : 'מטלה'
  const back = `tasks/class/${info.id}${exam ? '/exams' : ''}`
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = sessionStorage.getItem(key)
    return saved ? (JSON.parse(saved) as Draft) : emptyDraft(exam)
  })
  /** איזה טופס פתוח. מספר הוא שאלה שעורכים, ו־after הוא סעיף המשך אחרי השאלה ההיא */
  const [adding, setAdding] = useState<'own' | 'site' | number | { after: number } | null>(null)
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
  const after = adding !== null && typeof adding === 'object' ? adding.after : undefined
  const setItems = (next: Item[]) => setDraft({ ...draft, items: relink(next) })
  /** הסעיפים שאפשר לקחת מהם תשובה, לשאלה שבמקום at */
  const sources = (at: number) => sourcesBefore(items, at).map((s) => ({ id: s.id, value: s.value, name: `התשובה לשאלה ${numberOf(items, s.at)}` }))
  function remove(i: number) {
    const rest = items.filter((_, j) => j !== i)
    const next = rest[i]
    // כשמוחקים שאלה פותחת, הסעיף הבא פותח את השאלה במקומה
    if (!isPart(items, i) && next?.kind === 'own' && next.part) {
      const { part: _, ...head } = next
      rest[i] = head as Item
    }
    setItems(rest)
    setAdding(null)
  }

  async function send() {
    // נבדק כאן ולא בכפתור, כי הזמן עובר גם כשהמסך פתוח
    if (due && due.getTime() <= Date.now()) return setError('שעת הסיום כבר עברה. בחרו שעה מאוחרת יותר.')
    if (due && opens && opens >= due) return setError('מועד הפתיחה צריך להיות לפני מועד הנעילה.')
    setBusy(true)
    setError(null)
    try {
      const data = { title: draft.title.trim() || `${word} ${showDay(today)}`, items, due, ...(draft.noHints && { noHints: true as const }), ...(draft.noFormulas && { noFormulas: true as const }) }
      if (exam) await giveExam([info.id], { ...data, opens, minutes: draft.minutes ?? 45 })
      else await giveTask([info.id], data)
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
        <>
          <h2>
            {countQuestions(items.filter((_, i) => !isPart(items, i)).length)} ב{word}
          </h2>
          <ol className="list">
            {items.map((item, i) => (
              <li key={i} className="topic" data-part={isPart(items, i) || undefined}>
                <ItemText items={items} at={i} />
                <div className="actions">
                  {item.kind === 'own' && (
                    <button className="button small" onClick={() => setAdding(i)}>
                      עריכה
                    </button>
                  )}
                  {item.kind === 'own' && !isPart(items, i + 1) && items.length < MAX_ITEMS && (
                    <button className="button small" onClick={() => setAdding({ after: i })}>
                      + סעיף המשך
                    </button>
                  )}
                  <button className="button small" onClick={() => remove(i)}>
                    להסיר
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
      {adding === 'own' && <OwnForm onSave={(item) => add([item])} onCancel={() => setAdding(null)} />}
      {after !== undefined && (
        <OwnForm
          key={`after-${after}`}
          part
          sources={sources(after + 1)}
          onCancel={() => setAdding(null)}
          onSave={(item) => {
            setItems([...items.slice(0, after + 1), item, ...items.slice(after + 1)])
            setAdding(null)
          }}
        />
      )}
      {edited?.kind === 'own' && (
        <OwnForm
          key={adding as number}
          initial={edited}
          sources={isPart(items, adding as number) ? sources(adding as number) : []}
          onCancel={() => setAdding(null)}
          onSave={(item) => {
            setItems(items.map((old, i) => (i === adding ? item : old)))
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
                {items.length ? '+ לכתוב עוד שאלה' : '+ לכתוב שאלה'}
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
              {error && (
                <p className="feedback wrong" role="alert">
                  {error}
                </p>
              )}
              <button className="button primary" disabled={busy} onClick={() => void send()}>
                {busy ? 'שולחים…' : `לשלוח ל${info.name}`}
              </button>
            </section>
          )}
        </>
      )}
    </>
  )
}

/** שאלה כמו שהיא במטלה, עם התשובה. למורה בלבד */
export function ItemText({ items, at }: { items: Item[]; at: number }) {
  const number = numberOf(items, at)
  const question = questionOf(items[at]!)
  if (!question) return <span>{number}. שאלה שהוסרה מהאתר</span>
  return (
    <div className="item-text">
      <span>
        {number}. {question.text}
      </span>
      {question.image && <TaskImage id={question.image} />}
      {items[at]!.kind === 'own' && question.scene && <SceneView scene={question.scene} revealed skins={{}} stopped="" />}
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
