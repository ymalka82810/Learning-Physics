import { Framed } from '../shared/Framed'
import { useState } from 'react'
import { useWaiting } from '../account/requests'
import { Loading } from '../nerdy/Loading'
import { Tabs } from '../shared/Tabs'
import { DEMO_CLASS } from '../shared/owner'
import { refreshSummary } from '../site/summary'
import type { Role } from '../shared/types'
import './admin.css'
import { ClassSettings } from './ClassSettings'
import { loadClasses } from './data'
import { JoinRequests } from './JoinRequests'
import { OverviewTab } from './OverviewTab'
import { StudentPage } from './StudentPage'
import { StudentsTab } from './StudentsTab'
import { useLoaded } from './useLoaded'
import { PageHead } from '../shared/PageHead'
import { useTeacher } from '../teacher/current'

/**
 * התלמידים והגדרות הכיתה. הכיתה היא חלק מהכתובת: admin/<כיתה>/<עמוד>, ולכן כל מסך שייך לכיתה אחת בלבד.
 * בלי כיתה בכתובת זו הכיתה שכתובה בראש המסך, וכאן גם מחליפים אותה. כיתה חדשה פותחים רק באזור שלי.
 */
export function AdminPage({ role, path }: { role: Role; path: string[] }) {
  const { data: classes, error, run } = useLoaded(() => loadClasses(role))
  const [wanted, tab = 'students', item] = path
  const waiting = useWaiting()
  // אחרי אישור רשימת התלמידים נטענת מחדש
  const [approved, setApproved] = useState(0)
  const count = (classId: string) => waiting.filter((r) => r.classId === classId).length
  const current = useTeacher().info
  if (error && !classes) return <p className="feedback wrong">{error}</p>
  if (!classes) return <Loading />
  // הכיתה שבכתובת, ובלעדיה (או אם כבר אין כזאת) זו שכתובה בראש המסך
  const info = classes.find((c) => c.id === wanted) ?? classes.find((c) => c.id === current?.id) ?? classes[0]
  if (!info)
    return (
      <>
        <PageHead to="class" place="הכיתה" title="ניהול" />
        {error && <p className="feedback wrong">{error}</p>}
        <p>אין כיתה שאתם מלמדים. מבקשים לפתוח כיתה בהגדרות.</p>
      </>
    )

  // לכיתה לדוגמה אין הזמנות ואין מה למחוק
  const settings = info.id !== DEMO_CLASS
  const tabs = [
    ['students', count(info.id) > 0 ? `תלמידים (${count(info.id)})` : 'תלמידים'],
    ['overview', 'תמונת מצב'],
    ...(settings ? [['settings', 'הגדרות הכיתה']] : []),
  ] as [string, string][]
  return (
    <>
      {tab !== 'student' && <PageHead to="class" place="הכיתה" title="ניהול" />}
      <Tabs
        label={`ניהול ${info.name}`}
        tabs={tabs.map(([id, name]) => ({ path: `admin/${info.id}/${id}`, name, current: tab === id || (tab === 'student' && id === 'students') }))}
      />
      <Framed>
      {/* key: מעבר בין כיתות מתחיל כל מסך מחדש, כדי שלא יישאר בו שום דבר מהכיתה הקודמת */}
      {tab === 'student' && item ? (
        <StudentPage key={`${info.id}-${item}`} info={info} uid={item} />
      ) : tab === 'overview' ? (
        <OverviewTab key={info.id} info={info} />
      ) : tab === 'settings' && settings ? (
        <ClassSettings key={info.id} info={info} onReplace={(action) => run(action)} />
      ) : (
        <>
          <JoinRequests key={info.id} classId={info.id} onApproved={() => {
            setApproved((n) => n + 1)
            refreshSummary(info.id)
          }} />
          <StudentsTab key={`${info.id}-${approved}`} info={info} />
        </>
      )}
      </Framed>
    </>
  )
}
