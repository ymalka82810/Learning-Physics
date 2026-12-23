import { useClassName } from '../account/classes'
import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { Tile, Tiles } from '../shared/Tiles'

/** אזור הכיתה: שתי משבצות, דירוג או הודעות. */
export function ClassHubPage({ unread }: { unread: number }) {
  const { profile } = useSession()
  const className = useClassName(profile.classId)
  return (
    <>
      <h1>{className ?? 'הכיתה'}</h1>
      <Tiles>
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
