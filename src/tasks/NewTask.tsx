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
}

/** המורה מרכיב מטלה: מוסיף שאלות, ושולח לכיתה. מה שהוכן נשמר בלשונית עד השליחה. */
export function NewTask({ info }: { info: ClassInfo }) {
  const key = `task-draft/${info.id}`
  const [draft, setDraft] = useState<Draft>(() => {
    const saved = sessionStorage.getItem(key)
    return saved ? (JSON.parse(saved) as Draft) : { title: '', day: '', time: '20:00', items: [] }
  })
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
  const due = draft.day ? new Date(`${draft.day}T${draft.time || '23:59'}`) : null
  const edited = typeof adding === 'number' ? items[adding] : undefined

  async function send() {
    // נבדק כאן ולא בכפתור, כי הזמן עובר גם כשהמסך פתוח
    if (due && due.getTime() <= Date.now()) return setError('שעת הסיום כבר עברה. בחרו שעה מאוחרת יותר.')
    setBusy(true)
    setError(null)
    try {
      await giveTask(info.id, { title: draft.title.trim() || `מטלה ${showDay(today)}`, items, due, ...(draft.noHints && { noHints: true }), ...(draft.noFormulas && { noFormulas: true }) })
      sessionStorage.removeItem(key)
      go(`tasks/class/${info.id}`)
    } catch (e) {
      setError(`המטלה לא נשלחה. ${errorText(e) ?? ''}`)
      setBusy(false)
    }
  }

  return (
    <>
      <PageHead to={`tasks/class/${info.id}`} place="כל המטלות" title="מטלה חדשה" />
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
                שם המטלה (לא חובה)
                <input maxLength={80} value={draft.title} placeholder={`מטלה ${showDay(today)}`} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              </label>
              <div className="due">
                <label>
                  להגיש עד (לא חובה)
                  <input type="date" min={today} value={draft.day} onChange={(e) => setDraft({ ...draft, day: e.target.value })} />
                </label>
                <label>
                  בשעה
                  <input type="time" disabled={!draft.day} value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />
                </label>
              </div>
              <p className="muted">
                {due ? 'אחרי השעה הזאת המטלה ננעלת. מי שלא הגיש מקבל התראה באתר יממה, 3 שעות וחצי שעה לפני.' : 'בלי תאריך המטלה נשארת פתוחה.'}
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
export function ItemText({ item, number }: { item: Item; number: number }) {
  const question = questionOf(item)
  if (!question) return <span>{number}. שאלה שהוסרה מהאתר</span>
  return (
    <div className="item-text">
      <span>
        {number}. {question.text}
      </span>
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
