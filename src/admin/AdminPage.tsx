import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { InquiryPage } from '../messages/InquiryPage'
import { InquiryList } from '../messages/MessagesPage'
import { mastery } from '../practice/mastery'
import { errorText } from '../shared/errors'
import type { Inquiry, Role } from '../shared/types'
import { createClass, loadClasses, loadRoles, loadStudents, replaceCode, setRole, type ClassInfo, type Student } from './data'

export function AdminPage(props: { role: Role; inbox: Inquiry[] | null; tab?: string; item?: string }) {
  const { role, inbox, tab = 'inbox', item } = props
  if (tab === 'inbox' && item)
    return <InquiryPage key={item} admin inquiry={inbox?.find((i) => i.id === item)} loading={!inbox} />
  const tabs = [
    ['inbox', 'תיבת פניות'],
    ['progress', 'התקדמות הכיתה'],
    ...(role.role === 'head' ? [['classes', 'כיתות'], ['roles', 'הרשאות']] : []),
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
      {tab === 'roles' && role.role === 'head' && <Roles role={role} />}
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
  const answered = entries.reduce((sum, [, p]) => sum + p.answered, 0)
  const correct = entries.reduce((sum, [, p]) => sum + p.correct, 0)
  return (
    <li>
      <details>
        <summary className="row">
          <span>
            <strong>{student.name}</strong>
            <small>פעילות אחרונה: {student.lastActive?.toDate().toLocaleDateString('he-IL') ?? 'אין'}</small>
          </span>
          <small>{answered ? `${correct} נכונות מתוך ${answered}` : 'אין תרגול עדיין'}</small>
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
      <ul className="list">
        {data?.map((c) => (
          <li key={c.id} className="row">
            <span>
              <strong>{c.name}</strong>
              <small>
                קוד הצטרפות: <code dir="ltr">{c.codes.join(', ') || 'אין'}</code>
              </small>
            </span>
            <button className="button small" onClick={() => run(() => replaceCode(c))}>
              החלפת קוד
            </button>
          </li>
        ))}
      </ul>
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

function Roles({ role }: { role: Role }) {
  const { user } = useSession()
  const { data, error, run } = useLoaded(async () => {
    const [people, roles, classes] = await Promise.all([loadStudents(role), loadRoles(), loadClasses()])
    return { people, roles, classes }
  })
  return (
    <>
      <p className="muted">מנהל ראשי רואה את כל הכיתות וממנה מנהלים. מנהל כיתה רואה רק את הכיתה שלו.</p>
      {error && <p className="feedback wrong">{error}</p>}
      <ul className="list">
        {data?.people.map((p) => {
          const current = data.roles[p.uid]
          const value = !current ? '' : current.role === 'head' ? 'head' : current.classId
          return (
            <li key={p.uid} className="row">
              <span>
                <strong>{p.name}</strong>
                <small dir="ltr">{p.email}</small>
              </span>
              <select
                aria-label={`תפקיד של ${p.name}`}
                disabled={p.uid === user.uid}
                value={value}
                onChange={(e) => {
                  const next = e.target.value
                  void run(() =>
                    setRole(p.uid, next === '' ? null : next === 'head' ? { role: 'head' } : { role: 'class', classId: next }),
                  )
                }}
              >
                <option value="">תלמיד</option>
                {data.classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    מנהל כיתה: {c.name}
                  </option>
                ))}
                <option value="head">מנהל ראשי</option>
              </select>
            </li>
          )
        })}
      </ul>
    </>
  )
}
