import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { findSubtopic } from '../../content/topics'
import { formatPoints, gameState } from '../game/rules'
import { InquiryPage } from '../messages/InquiryPage'
import { InquiryList } from '../messages/MessagesPage'
import { mastery } from '../practice/mastery'
import { errorText } from '../shared/errors'
import type { Inquiry, Role } from '../shared/types'
import { createClass, loadClasses, loadStudents, replaceCode, type ClassInfo, type Student } from './data'

export function AdminPage(props: { role: Role; inbox: Inquiry[] | null; tab?: string; item?: string }) {
  const { role, inbox, tab = 'inbox', item } = props
  if (tab === 'inbox' && item)
    return <InquiryPage key={item} admin inquiry={inbox?.find((i) => i.id === item)} loading={!inbox} />
  const tabs = [
    ['inbox', 'תיבת פניות'],
    ['progress', 'התקדמות הכיתה'],
    ...(role.role === 'head' ? [['classes', 'כיתות']] : []),
  ] as [string, string][]
  return (
    <>
      <h1>ניהול</h1>
      <div className="levels" role="group" aria-label="אזורי ניהול">
        {tabs.map(([id, name]) => (
          <a key={id} className="button small" href={`#/admin/${id}`} aria-current={tab === id ? 'true' : undefined}>
            {name}
          </a>
        ))}
      </div>
      {tab === 'inbox' && <Inbox inbox={inbox} />}
      {tab === 'progress' && <ClassProgress role={role} />}
      {tab === 'classes' && role.role === 'head' && <Classes />}
    </>
  )
}

/** טוען נתונים פעם אחת, עם אפשרות לרענן אחרי שינוי. */
function useLoaded<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => {
    try {
      setData(await load())
      setError(null)
    } catch (e) {
      setError(errorText(e))
    }
    // load קבוע לכל אורך חיי המסך
  }, [])
  useEffect(() => void refresh(), [refresh])
  /** מריץ פעולה, מציג שגיאה אם נכשלה, ומרענן */
  async function run(action: () => Promise<void>) {
    try {
      await action()
      await refresh()
    } catch (e) {
      setError(errorText(e))
    }
  }
  return { data, error, run }
}

function Inbox({ inbox }: { inbox: Inquiry[] | null }) {
  if (!inbox) return <p className="muted">טוען…</p>
  if (inbox.length === 0) return <p className="muted">אין פניות.</p>
  const open = inbox.filter((i) => i.status !== 'answered')
  const closed = inbox.filter((i) => i.status === 'answered')
  return (
    <>
      <h2>מחכות למענה</h2>
      {open.length === 0 && <p className="muted">הכול נענה.</p>}
      <InquiryList inquiries={open} base="admin/inbox" names />
      {closed.length > 0 && <h2>נענו</h2>}
      <InquiryList inquiries={closed} base="admin/inbox" names />
    </>
  )
}

function ClassProgress({ role }: { role: Role }) {
  const { data, error } = useLoaded(async () => {
    const [students, classes] = await Promise.all([
      loadStudents(role),
      role.role === 'head' ? loadClasses() : Promise.resolve([] as ClassInfo[]),
    ])
    return { students: students.filter((s) => s.classId), classes }
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <p className="muted">טוען…</p>
  if (data.students.length === 0) return <p className="muted">עוד לא הצטרפו תלמידים.</p>
  const classIds = [...new Set(data.students.map((s) => s.classId))]
  return classIds.map((classId) => (
    <section key={classId}>
      <h2>{data.classes.find((c) => c.id === classId)?.name ?? 'הכיתה שלי'}</h2>
      <ul className="list">
        {data.students.filter((s) => s.classId === classId).map((s) => (
          <StudentRow key={s.uid} student={s} />
        ))}
      </ul>
    </section>
  ))
}

function StudentRow({ student }: { student: Student }) {
  const entries = Object.entries(student.progress)
  const game = gameState(student.progress)
  const answered = game.wins + game.losses
  return (
    <li>
      <details>
        <summary className="row">
          <span>
            <strong>{student.name}</strong>
            <small>פעילות אחרונה: {student.lastActive?.toDate().toLocaleDateString('he-IL') ?? 'אין'}</small>
          </span>
          <small>{answered ? `רמה ${game.level}, ${formatPoints(game.points)} נקודות. ${game.wins} נכונות מתוך ${answered}` : 'אין תרגול עדיין'}</small>
        </summary>
        {entries.map(([id, p]) => (
          <p key={id} className="row">
            <span>{findSubtopic(id)?.subtopic.title ?? id}</span>
            <small>
              {mastery(p).label}, {p.correct} מתוך {p.answered}
            </small>
          </p>
        ))}
      </details>
    </li>
  )
}

function Classes() {
  const { data, error, run } = useLoaded(loadClasses)
  const [name, setName] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    void run(async () => {
      await createClass(name)
      setName('')
    })
  }
  return (
    <>
      {error && <p className="feedback wrong">{error}</p>}
      {data?.length === 0 && <p>כותבים שם לכיתה, ומקבלים קישור הזמנה לשליחה לתלמידים.</p>}
      {data?.map((c) => (
        <ClassCard key={c.id} info={c} onReplace={() => run(() => replaceCode(c))} />
      ))}
      <form className="card" onSubmit={submit}>
        <label>
          שם כיתה חדשה
          <input maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="button primary" disabled={!name.trim()}>
          פתיחת כיתה
        </button>
      </form>
    </>
  )
}

function ClassCard({ info, onReplace }: { info: ClassInfo; onReplace: () => void }) {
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
    <div className="card">
      <strong>{info.name}</strong>
      {code && (
        <p className="muted">
          קוד הכיתה: <code dir="ltr">{code}</code>
        </p>
      )}
      <div className="actions">
        {code && (
          <button className="button primary" onClick={() => share().catch(console.error)}>
            {copied ? 'הקישור הועתק' : 'שליחת קישור הזמנה'}
          </button>
        )}
        <button className="button quiet" onClick={onReplace}>
          ביטול הקישור ויצירת חדש
        </button>
      </div>
    </div>
  )
}
