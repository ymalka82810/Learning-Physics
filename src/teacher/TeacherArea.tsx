import type { ReactNode } from 'react'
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
  const { info, classes, error } = useTeacher()
  if (error) return <p className="feedback wrong">{error}</p>
  if (!classes) return <Loading />
  if (!info)
    return (
      <>
        <h1>{title}</h1>
        <p>אין כיתה שאתם מלמדים. פתיחת כיתה מתחילה בבקשה למנהל האתר.</p>
        <a className="button primary" href="#/me/new-class">
          בקשה לפתוח כיתה
        </a>
      </>
    )
  return (
    <>
      {!bare && (home ? <h1>{title}</h1> : <PageHead to="" place="מלמדים" title={title} />)}
      {children(info)}
    </>
  )
}
