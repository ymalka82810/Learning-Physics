import { useClassName } from '../account/classes'
import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { Tile, Tiles } from '../shared/Tiles'
import { GroveBanner } from './GrovePage'

/** אזור הכיתה: דירוג והודעות, ולמורה גם ניהול. waiting: מי שמחכה לאישור הצטרפות. elsewhere: מה מחכה בכיתות האחרות שלו */
export function ClassHubPage({ unread, waiting, elsewhere }: { unread: number; waiting: number; elsewhere: number }) {
  const { profile, role } = useSession()
  const own = useClassName(profile.classId)
  return (
    <>
      <h1>{role ? 'הכיתה' : (own ?? 'הכיתה')}</h1>
      <GroveBanner />
      <Tiles>
        {role && (
          <Tile wide href="#/admin" name="ניהול" picture={<Doodle name="atom" />} badge={waiting + elsewhere}>
            {elsewhere > 0 ? `בכיתות אחרות מחכים ${elsewhere}` : waiting === 0 ? 'תלמידים, התקדמות והחלפת כיתה' : waiting === 1 ? 'בקשה אחת להצטרף מחכה' : `${waiting} בקשות להצטרף מחכות`}
          </Tile>
        )}
        <Tile href="#/class/ranking" name="דירוג" picture={<Doodle name="podium" />}>
          מי צבר הכי הרבה נקודות
        </Tile>
        <Tile href="#/messages" name="הודעות" picture={<Doodle name="chat" />} badge={unread}>
          {unread === 0 ? 'צ׳אט הכיתה והשיחות הפרטיות' : unread === 1 ? 'הודעה אחת מחכה' : `${unread} הודעות מחכות`}
        </Tile>
      </Tiles>
    </>
  )
}
