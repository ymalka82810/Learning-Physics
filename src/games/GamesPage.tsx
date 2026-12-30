import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { Loading } from '../nerdy/Loading'
import { dailyState } from '../practice/daily'
import { PageHead } from '../shared/PageHead'
import { Tile, Tiles } from '../shared/Tiles'
import { currentMission, stageNumber } from '../story/story'
import { dayOf, isStudied, storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { useNow } from '../tasks/deadline'
import { MEMORY_KEY, nextLevel, topicsToPlay } from './pairs'
import { levelsToPlay, nextLevel as nextTargetLevel, TARGET_KEY } from './target'

/** אזור המשחקים: הסיפור, התרגול וכל משחק שנוסיף. משחק חדש הוא עוד משבצת כאן. */
export function GamesPage() {
  const { progress, daily } = useSession().profile
  const plan = useStudyPlan()
  // מסך שנשאר פתוח מתעדכן כשעובר יום
  const day = dayOf(new Date(useNow()))
  if (plan === undefined) return <Loading />
  const story = storyShown(plan)
  const mission = currentMission(progress)
  const review = dailyState(daily, plan, day)
  const topics = topicsToPlay((id) => isStudied(plan, id, day))
  const finished = topics.filter((t) => nextLevel(t, progress[MEMORY_KEY]?.records) === null).length
  const targets = levelsToPlay((id) => isStudied(plan, id, day))
  const aim = nextTargetLevel(targets, progress[TARGET_KEY]?.records)
  return (
    <>
      <PageHead to="" place="לומדים" title="משחקים" />
      <Tiles>
        {story && (
          <Tile href="#/story" name="סיפור" picture={<Doodle name="mountain" />}>
            {mission ? `שלב ${stageNumber(mission)}: ${mission.title}` : 'עברתם את כל השלבים'}
          </Tile>
        )}
        <Tile wide={!story} href="#/practice" name="תרגול" picture={<Doodle name="graph" />}>
          {!review ? 'שאלות לפי נושא' : review.finished ? 'החזרה היומית בוצעה' : `חזרה יומית: ${review.done} מתוך ${review.all}`}
        </Tile>
        <Tile wide href="#/games/pairs" name="מצאו את הזוג" picture={<Doodle name="cards" />}>
          {finished > 0 ? `סיימתם ${finished} מתוך ${topics.length} לוחות` : 'לכל נוסחה יש קלף שמתאים לה'}
        </Tile>
        <Tile wide href="#/games/target" name="פגיעה במטרה" picture={<Doodle name="parabola" />}>
          {targets.length === 0 ? 'ייפתח כשתלמדו זריקה אופקית' : aim ? `רמה ${targets.indexOf(aim) + 1} מתוך ${targets.length}` : 'עברתם את כל הרמות'}
        </Tile>
      </Tiles>
    </>
  )
}
