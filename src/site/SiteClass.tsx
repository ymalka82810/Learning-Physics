import { percent } from '../admin/activityText'
import { ClassSettings } from '../admin/ClassSettings'
import { Tiles } from '../admin/Tiles'
import { useLoaded } from '../admin/useLoaded'
import { formatPoints } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { PageHead } from '../shared/PageHead'
import { loadSite } from './data'

/** כיתה אחת אצל מנהל האתר: המספרים שלה, קישור ההזמנה, המורים והמחיקה */
export function SiteClass({ classId }: { classId: string }) {
  const { data, error, run } = useLoaded(loadSite)
  const found = data?.classes.find((c) => c.info.id === classId)
  return (
    <>
      <PageHead to="" place="ניהול האתר" title={found?.info.name ?? 'כיתה'} />
      {error && <p className="feedback wrong">{error}</p>}
      {!data && !error && <Loading />}
      {data && !found && <p>הכיתה הזאת כבר לא קיימת.</p>}
      {found && (
        <>
          <Tiles
            items={[
              ['תלמידים', formatPoints(found.students)],
              ['נכנסו השבוע', `${found.active} מתוך ${found.students}`],
              ['שאלות ושלבים', formatPoints(found.answered)],
              ['הצלחה', percent(found.correct, found.answered)],
              ['מחכים לאישור המורה', formatPoints(found.waiting)],
            ]}
          />
          <ClassSettings info={found.info} onReplace={run} after="" />
        </>
      )}
    </>
  )
}
