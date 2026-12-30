import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { Loading } from '../nerdy/Loading'
import { PageHead } from '../shared/PageHead'
import { Tile, Tiles } from '../shared/Tiles'
import { dayOf, isStudied } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { useNow } from '../tasks/deadline'
import { MEMORY_KEY, nextLevel, topicsToPlay } from './pairs'

/** אזור המשחקים. משחק חדש הוא עוד משבצת כאן. הסיפור והתרגול הם אזורים נפרדים במסך הבית. */
export function GamesPage() {
  const { progress } = useSession().profile
  const plan = useStudyPlan()
  // מסך שנשאר פתוח מתעדכן כשעובר יום
  const day = dayOf(new Date(useNow()))
  if (plan === undefined) return <Loading />
  const topics = topicsToPlay((id) => isStudied(plan, id, day))
  const finished = topics.filter((t) => nextLevel(t, progress[MEMORY_KEY]?.records) === null).length
  return (
    <>
      <PageHead to="" place="לומדים" title="משחקים" />
      <Tiles>
        <Tile wide href="#/games/pairs" name="מצאו את הזוג" picture={<Doodle name="cards" />}>
          {finished > 0 ? `סיימתם ${finished} מתוך ${topics.length} לוחות` : 'לכל נוסחה יש קלף שמתאים לה'}
        </Tile>
      </Tiles>
    </>
  )
}
