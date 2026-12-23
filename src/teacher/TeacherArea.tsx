import { useEffect, useState, type ReactNode } from 'react'
import { useSession } from '../account/session'
import { loadClasses, type ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { Loading } from '../nerdy/Loading'
import { go } from '../shared/router'
import { ClassBar } from './ClassBar'
import { lastClass, rememberClass } from './lastClass'

interface Props {
  title: string
  /** הכיתה שבכתובת. בלעדיה נשארים בכיתה האחרונה שעבדו בה */
  classId?: string
  /** הכתובת של המסך הזה בכיתה אחרת. חסר במסך הבית, שהכיתה לא חלק מהכתובת שלו */
  path?: (classId: string) => string
  /** מסך פנימי, עם כותרת וחזרה משלו */
  bare?: boolean
  count?: Record<string, number>
  children: (info: ClassInfo, classes: ClassInfo[]) => ReactNode
}

/** המסגרת של כל אזור של מורה: פס הכיתה, הכותרת, והתוכן של כיתה אחת בלבד. */
export function TeacherArea({ title, classId, path, bare, count, children }: Props) {
  const { role } = useSession()
  const { data: classes, error } = useLoaded(() => loadClasses(role!))
  const [picked, setPicked] = useState(lastClass)
  const info = classes && (classes.find((c) => c.id === classId) ?? classes.find((c) => c.id === picked) ?? classes[0])
  useEffect(() => {
    if (info) rememberClass(info.id)
  }, [info?.id])
  if (error) return <p className="feedback wrong">{error}</p>
  if (!classes) return <Loading />
  if (!info)
    return (
      <>
        <h1>{title}</h1>
        {role!.role === 'head' ? (
          <>
            <p>קודם פותחים כיתה, ואז אפשר לקבוע מה פתוח בה ולתת מטלות.</p>
            <a className="button primary" href="#/admin/classes">
              פתיחת כיתה
            </a>
          </>
        ) : (
          <p>אין כיתה שאתם מנהלים.</p>
        )}
      </>
    )
  function pick(id: string) {
    setPicked(id)
    if (path) go(path(id))
  }
  return (
    <>
      {!bare && (
        <>
          <ClassBar classes={classes} info={info} count={count} back={path && { to: '', place: 'מלמדים' }} onPick={pick} />
          <h1>{title}</h1>
        </>
      )}
      {children(info, classes)}
    </>
  )
}
