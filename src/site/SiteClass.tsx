import { Doodle } from '../nerdy/Doodle'
import { Empty, Framed } from '../shared/Framed'
import { claimOldClass } from '../account/classRequests'
import { useSession } from '../account/session'
import { percent } from '../admin/activityText'
import { Tiles } from '../admin/Tiles'
import { useLoaded } from '../admin/useLoaded'
import { formatPoints } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { Confirm } from '../shared/Confirm'
import { OLD_CLASSES_UNTIL } from '../shared/owner'
import { PageHead } from '../shared/PageHead'
import { loadSite } from './data'

/** כיתה אחת אצל מנהל האתר: רק המספרים הכלליים שלה */
export function SiteClass({ classId }: { classId: string }) {
  const { user, head } = useSession()
  const { data, error, run } = useLoaded(loadSite)
  const found = data?.classes.find((c) => c.info.id === classId)
  const summary = found?.summary
  return (
    <Framed>
      <PageHead to="" place="ניהול האתר" title={found?.info.name ?? 'כיתה'} />
      {error && <p className="feedback wrong">{error}</p>}
      {!data && !error && <Loading />}
      {data && !found && <p>הכיתה הזאת כבר לא קיימת.</p>}
      {found?.info.teacher && (
        <div className="card picture-pick">
          <Doodle name="house" />
          <p className="teacher-name">מורה: {found.info.teacher}</p>
        </div>
      )}
      {found && !summary && <Empty picture="pendulum">המספרים יופיעו אחרי שמורה הכיתה ייכנס לאתר.</Empty>}
      {summary && (
        <Tiles
          items={[
            ['תלמידים', formatPoints(summary.students)],
            ['נכנסו השבוע', `${summary.active} מתוך ${summary.students}`],
            ['שאלות ושלבים', formatPoints(summary.answered)],
            ['הצלחה', percent(summary.correct, summary.answered)],
          ]}
        />
      )}
      {head && found && !found.hasTeacher && found.info.createdAt < OLD_CLASSES_UNTIL && (
        <div className="card">
          <p>הכיתה נפתחה לפני שמורים ביקשו לפתוח כיתות, ואין לה מורה. אפשר להיות המורה שלה, ואז היא תופיע ב״החשבון שלי״.</p>
          <Confirm label="להיות המורה של הכיתה" title={`להיות המורה של ״${found.info.name}״?`} action="כן" onConfirm={() => run(() => claimOldClass(user.uid, classId))}>
            <p>תראו את התלמידים של הכיתה, את התשובות שלהם ואת ההודעות.</p>
          </Confirm>
        </div>
      )}
    </Framed>
  )
}
