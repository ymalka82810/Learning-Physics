import { useState, type FormEvent } from 'react'
import { useWaiting } from '../account/requests'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { go } from '../shared/router'
import { Tabs } from '../shared/Tabs'
import type { Role } from '../shared/types'
import './admin.css'
import { ClassSettings } from './ClassSettings'
import { createClass, loadClasses, type ClassInfo } from './data'
import { JoinRequests } from './JoinRequests'
import { StudentPage } from './StudentPage'
import { StudentsTab } from './StudentsTab'
import { StudyPlanTab } from './StudyPlanTab'
import { useMisses } from '../tasks/data'
import { TasksTab } from '../tasks/TasksTab'
import { useLoaded } from './useLoaded'
import { BackButton, PageHead } from '../shared/PageHead'

/** כמה צבעים יש לכיתות ב־admin.css */
const COLORS = 6

/**
 * אזור הניהול. הכיתה היא חלק מהכתובת: admin/<כיתה>/<עמוד>, ולכן כל מסך שייך לכיתה אחת בלבד.
 * מי שמנהל כיתה אחת נכנס ישר אליה, ומי שמנהל כמה בוחר קודם כיתה.
 */
export function AdminPage({ role, path }: { role: Role; path: string[] }) {
  const { data: classes, error, run } = useLoaded(() => loadClasses(role))
  const [wanted, tab = 'students', item] = path
  const waiting = useWaiting()
  const misses = useMisses()
  // אחרי אישור רשימת התלמידים נטענת מחדש
  const [approved, setApproved] = useState(0)
  const count = (classId: string) => waiting.filter((r) => r.classId === classId).length
  if (error && !classes) return <p className="feedback wrong">{error}</p>
  if (!classes) return <Loading />
  const head = role.role === 'head'
  const info = classes.find((c) => c.id === wanted) ?? (!wanted && classes.length === 1 ? classes[0] : undefined)
  if (!info)
    return (
      <>
        <PageHead to="me" place="האזור שלי" title={classes.length > 1 ? 'איזו כיתה לנהל?' : 'ניהול'} />
        {error && <p className="feedback wrong">{error}</p>}
        {classes.map((c, i) => (
          <a key={c.id} className="class-card" data-color={i % COLORS} href={`#/admin/${c.id}`}>
            <strong>{c.name}</strong>
            {count(c.id) > 0 && <small>{count(c.id)} מחכים לאישור</small>}
            <span aria-hidden="true">‹</span>
          </a>
        ))}
        {classes.length === 0 && <p>{head ? 'כותבים שם לכיתה, ומקבלים קישור הזמנה לשליחה לתלמידים.' : 'אין כיתה שאתם מנהלים.'}</p>}
        {head && <NewClass onCreate={(name) => run(() => createClass(name))} />}
      </>
    )

  const tabs = [
    ['students', count(info.id) > 0 ? `תלמידים (${count(info.id)})` : 'תלמידים'],
    ['tasks', misses.fresh[info.id] ? `מטלות (${misses.fresh[info.id]})` : 'מטלות'],
    ['plan', 'ציר לימוד'],
    ...(head ? [['settings', 'הגדרות הכיתה']] : []),
  ] as [string, string][]
  return (
    <>
      {/* במסך של תלמיד או של מטלה חוזרים לרשימה, ולא לכיתות */}
      <ClassBar classes={classes} info={info} tab={tab === 'student' ? 'students' : tab} back={tab !== 'student' && !(tab === 'tasks' && item) && (head || classes.length > 1)} />
      <Tabs
        label={`ניהול ${info.name}`}
        tabs={tabs.map(([id, name]) => ({ path: `admin/${info.id}/${id}`, name, current: tab === id || (tab === 'student' && id === 'students') }))}
      />
      {/* key: מעבר בין כיתות מתחיל כל מסך מחדש, כדי שלא יישאר בו שום דבר מהכיתה הקודמת */}
      {tab === 'student' && item ? (
        <StudentPage key={item} info={info} uid={item} />
      ) : tab === 'tasks' ? (
        <TasksTab key={`${info.id}/${item ?? ''}`} info={info} item={item} />
      ) : tab === 'plan' ? (
        <StudyPlanTab key={info.id} info={info} />
      ) : tab === 'settings' && head ? (
        <ClassSettings key={info.id} info={info} onReplace={(action) => run(action)} />
      ) : (
        <>
          <JoinRequests key={info.id} classId={info.id} onApproved={() => setApproved((n) => n + 1)} />
          <StudentsTab key={`${info.id}-${approved}`} info={info} />
        </>
      )}
    </>
  )
}

/** תמיד בראש המסך, גם בגלילה: באיזו כיתה נמצאים, בצבע שלה, ומעבר לכיתה אחרת. */
function ClassBar({ classes, info, tab, back }: { classes: ClassInfo[]; info: ClassInfo; tab: string; back: boolean }) {
  return (
    <div className="class-bar" data-color={classes.indexOf(info) % COLORS}>
      {back && <BackButton to="admin/classes" place="כל הכיתות" />}
      <span>מנהלים את</span>
      {classes.length > 1 ? (
        <Picker
          bare
          label="הכיתה שמנהלים עכשיו"
          value={info.id}
          options={classes.map((c) => ({ value: c.id, name: c.name }))}
          onChange={(id) => id !== info.id && go(`admin/${id}/${tab}`)}
        />
      ) : (
        <strong>{info.name}</strong>
      )}
    </div>
  )
}

function NewClass({ onCreate }: { onCreate: (name: string) => Promise<void> }) {
  const [name, setName] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim()) void onCreate(name).then(() => setName(''))
  }
  return (
    <form className="card" onSubmit={submit}>
      <label>
        שם כיתה חדשה
        <input maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <button className="button primary" disabled={!name.trim()}>
        פתיחת כיתה
      </button>
    </form>
  )
}
