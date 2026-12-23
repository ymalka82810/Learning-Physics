import type { ReactNode } from 'react'
import { useSession } from '../account/session'
import type { ClassInfo } from '../admin/data'
import { Loading } from '../nerdy/Loading'
import { PageHead } from '../shared/PageHead'
import { useTeacher } from './current'

interface Props {
  title: string
  /** מסך הבית, בלי כפתור חזרה */
  home?: boolean
  /** מסך פנימי, עם כותרת וחזרה משלו */
  bare?: boolean
  children: (info: ClassInfo) => ReactNode
}

/** המסגרת של כל אזור של מורה: הכותרת, והתוכן של הכיתה שכתובה בראש המסך. */
export function TeacherArea({ title, home, bare, children }: Props) {
  const { role } = useSession()
  const { info, classes, error } = useTeacher()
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
  return (
    <>
      {!bare && (home ? <h1>{title}</h1> : <PageHead to="" place="מלמדים" title={title} />)}
      {children(info)}
    </>
  )
}
