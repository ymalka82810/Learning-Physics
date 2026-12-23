import { useState, type FormEvent } from 'react'
import { findSubtopic } from '../../content/topics'
import { formatPoints, gameState } from '../game/rules'
import { mastery } from '../practice/mastery'
import { Confirm } from '../shared/Confirm'
import { Tabs } from '../shared/Tabs'
import type { Role } from '../shared/types'
import { createClass, loadClasses, loadStudents, replaceCode, type ClassInfo, type Student } from './data'
import { StudyPlanTab } from './StudyPlanTab'
import { useLoaded } from './useLoaded'
import { Loading } from '../nerdy/Loading'

export function AdminPage({ role, tab = 'progress' }: { role: Role; tab?: string }) {
  const tabs = [
    ['progress', 'התקדמות הכיתה'],
    ['plan', 'ציר לימוד'],
    ...(role.role === 'head' ? [['classes', 'כיתות']] : []),
  ] as [string, string][]
  return (
    <>
      <p className="crumb">
        <a href="#/me">האזור שלי</a>
      </p>
      <h1>ניהול</h1>
      <Tabs label="אזורי ניהול" tabs={tabs.map(([id, name]) => ({ path: `admin/${id}`, name, current: tab === id }))} />
      {tab === 'progress' && <ClassProgress role={role} />}
      {tab === 'plan' && <StudyPlanTab role={role} />}
      {tab === 'classes' && role.role === 'head' && <Classes />}
    </>
  )
}

function ClassProgress({ role }: { role: Role }) {
  const { data, error } = useLoaded(async () => {
    const [students, classes] = await Promise.all([loadStudents(role), loadClasses(role)])
    return { students: students.filter((s) => s.classId), classes }
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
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
  const { data, error, run, refresh } = useLoaded(() => loadClasses({ role: 'head' }))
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
        <ClassCard key={c.id} info={c} onReplace={() => replaceCode(c).then(refresh)} />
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

function ClassCard({ info, onReplace }: { info: ClassInfo; onReplace: () => Promise<void> }) {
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
        <Confirm label="ביטול הקישור ויצירת חדש" className="button quiet" title="לבטל את הקישור?" action="כן, לבטל" onConfirm={onReplace}>
          <p>מי שקיבל את הקישור הישן ועוד לא הצטרף, יצטרך קישור חדש. מי שכבר בכיתה נשאר בה.</p>
        </Confirm>
      </div>
    </div>
  )
}
