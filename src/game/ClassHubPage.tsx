import { useClassName } from '../account/classes'
import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { Tile, Tiles } from '../shared/Tiles'

/** אזור הכיתה: דירוג והודעות, ולמורה גם התלמידים. waiting: מי שמחכה לאישור הצטרפות */
export function ClassHubPage({ unread, waiting }: { unread: number; waiting: number }) {
  const { profile, role } = useSession()
  const className = useClassName(profile.classId)
  return (
    <>
      <h1>{className ?? 'הכיתה'}</h1>
      <Tiles>
        {role && (
          <Tile wide href="#/admin" name="תלמידים" picture={<Doodle name="atom" />} badge={waiting}>
            {waiting === 0 ? 'התקדמות, מי צריך עזרה וקישור הזמנה' : waiting === 1 ? 'בקשה אחת להצטרף מחכה' : `${waiting} בקשות להצטרף מחכות`}
          </Tile>
        )}
        <Tile href="#/class/ranking" name="דירוג" picture={<Doodle name="podium" />}>
          מי צבר הכי הרבה נקודות
        </Tile>
        <Tile href="#/messages" name="הודעות" picture={<Doodle name="chat" />} badge={unread}>
          {unread === 0 ? 'צ׳אט ופניות' : unread === 1 ? 'הודעה אחת מחכה' : `${unread} הודעות מחכות`}
        </Tile>
      </Tiles>
    </>
  )
}
