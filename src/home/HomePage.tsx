import { usePreview } from '../account/preview'
import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { dailyState } from '../practice/daily'
import { nextStep } from '../practice/next-step'
import { Tile, Tiles } from '../shared/Tiles'
import { currentMission, stageNumber } from '../story/story'
import { dayOf, storyShown } from '../study/plan'
import { useNow } from '../tasks/deadline'
import { useTasks, waitingExams, waitingTasks } from '../tasks/data'
import { useStudyPlan } from '../study/useStudyPlan'

/** מסך הבית של התלמיד: סיפור, תרגול, מטלות ומבחנים, ועל כל משבצת מה מחכה בה. */
export function HomePage() {
  const session = useSession()
  const { progress, daily } = session.profile
  // אזור המשחקים מחליף את הסיפור והתרגול. בינתיים רק אצל מנהלי האתר
  const games = usePreview()
  // מסך שנשאר פתוח מתעדכן כשעובר יום או כשעובר מועד
  const now = useNow()
  const mine = useTasks()
  const waiting = waitingTasks(mine)
  const exams = waitingExams(mine)
  const plan = useStudyPlan()
  // עד שיודעים אם המורה הסתיר את הסיפור לא מציגים אותו
  const story = plan !== undefined && storyShown(plan)
  const mission = currentMission(progress)
  // עד שציר הלימוד נטען לא יודעים אם יש חזרה יומית
  const review = plan === undefined ? null : dailyState(daily, plan, dayOf(new Date(now)))
  // ממתינים למטלות ולציר, כדי שההמלצה לא תתחלף מול העיניים
  const next = mine === undefined || plan === undefined ? null : nextStep({ tasks: mine, daily, progress, plan, now })
  return (
    <>
      {next && (
        <section className="card next-step">
          <small>הדבר הבא שלך</small>
          <h2>{next.title}</h2>
          <p>{next.why}</p>
          <a className="button primary" href={next.href}>
            {next.action}
          </a>
        </section>
      )}
      <h1>מה לומדים עכשיו?</h1>
      <Tiles>
        {games && (
          <Tile wide href="#/games" name="משחקים" picture={<Doodle name="mountain" />}>
            {story ? 'סיפור, תרגול ומצאו את הזוג' : 'תרגול ומצאו את הזוג'}
          </Tile>
        )}
        {!games && story && (
          <Tile href="#/story" name="סיפור" picture={<Doodle name="mountain" />}>
            {mission ? `שלב ${stageNumber(mission)}: ${mission.title}` : 'עברתם את כל השלבים'}
          </Tile>
        )}
        {!games && (
          <Tile wide={!story} href="#/practice" name="תרגול" picture={<Doodle name="graph" />}>
            {!review ? 'שאלות לפי נושא' : review.finished ? 'החזרה היומית בוצעה' : `חזרה יומית: ${review.done} מתוך ${review.all}`}
          </Tile>
        )}
        {/* מי שלא בכיתה לא מקבל מטלות ומבחנים */}
        {mine !== null && (
          <>
            <Tile href="#/tasks" name="מטלות" picture={<Doodle name="apple" />} badge={waiting}>
              {waiting === 0 ? 'אין מטלות שמחכות לכם' : waiting === 1 ? 'מטלה אחת מחכה לכם' : `${waiting} מטלות מחכות לכם`}
            </Tile>
            <Tile href="#/tasks/exams" name="מבחנים" picture={<Doodle name="pendulum" />} badge={exams}>
              {exams === 0 ? 'אין מבחן פתוח' : exams === 1 ? 'מבחן אחד מחכה לכם' : `${exams} מבחנים מחכים לכם`}
            </Tile>
          </>
        )}
      </Tiles>
    </>
  )
}
