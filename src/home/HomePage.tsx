import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { dailyState } from '../practice/daily'
import { Tile, Tiles } from '../shared/Tiles'
import { currentMission, missions } from '../story/story'
import { dayOf } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'

/** מסך הבית: שתי משבצות, סיפור או תרגול, ועל כל אחת מה מחכה בה. */
export function HomePage() {
  const { progress, daily } = useSession().profile
  const plan = useStudyPlan()
  const mission = currentMission(progress)
  // עד שציר הלימוד נטען לא יודעים אם יש חזרה יומית
  const review = plan === undefined ? null : dailyState(daily, plan, dayOf())
  return (
    <>
      <h1>מה לומדים עכשיו?</h1>
      <Tiles>
        <Tile href="#/story" name="סיפור" picture={<Doodle name="mountain" />}>
          {mission ? `שלב ${missions.indexOf(mission) + 1}: ${mission.title}` : 'עברתם את כל השלבים'}
        </Tile>
        <Tile href="#/practice" name="תרגול" picture={<Doodle name="graph" />}>
          {!review ? 'שאלות לפי נושא' : review.finished ? 'החזרה היומית בוצעה' : `חזרה יומית: ${review.done} מתוך ${review.all}`}
        </Tile>
      </Tiles>
    </>
  )
}
