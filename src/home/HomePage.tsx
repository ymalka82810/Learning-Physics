import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { dailyState } from '../practice/daily'
import { Tile, Tiles } from '../shared/Tiles'
import { currentMission, missions } from '../story/story'
import { dayOf } from '../study/plan'
import { useMisses, useTasks, waitingTasks } from '../tasks/data'
import { useStudyPlan } from '../study/useStudyPlan'

/** מסך הבית: סיפור, תרגול ומטלות, ועל כל משבצת מה מחכה בה. */
export function HomePage() {
  const session = useSession()
  const { progress, daily } = session.profile
  const mine = useTasks()
  const waiting = waitingTasks(mine)
  const misses = useMisses()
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
        {/* מי שלא מקבל מטלות ולא נותן אותן לא רואה את המשבצת */}
        {(mine !== null || session.role) && (
          <Tile wide href="#/tasks" name="מטלות ומבחנים" picture={<Doodle name="apple" />} badge={waiting + misses.total}>
            {mine === null
              ? misses.total > 0
                ? `תשובות לא נכונות של תלמידים: ${misses.total}`
                : 'לתת מטלה לכיתה, ולראות מי עשה'
              : waiting === 0
                ? 'אין מטלות שמחכות לכם'
                : waiting === 1
                  ? 'דבר אחד מהמורה מחכה לכם'
                  : `${waiting} מטלות ומבחנים מהמורה מחכים לכם`}
          </Tile>
        )}
      </Tiles>
    </>
  )
}
