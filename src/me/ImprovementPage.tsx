import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { percent } from '../admin/activityText'
import { Bars } from '../admin/Bars'
import { loadDays } from '../admin/data'
import '../admin/admin.css'
import { useLoaded } from '../admin/useLoaded'
import { formatPoints } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { pastExams } from '../practice/exam'
import { loadMyAnswers } from '../practice/history'
import { showMinutes } from '../study/activity'
import { PERIOD, periodTotals, successRate, topicChanges, weeks } from '../study/improvement'
import { addDays, dayOf, showDay } from '../study/plan'

const WEEKS = 8
const ANSWERS = 300

const short = (day: string) => showDay(day).split('.').slice(0, 2).join('.')

/** האם משתפרים: השבוע מול השבוע שעבר, לאורך השבועות, לפי נושא ובמבחנים */
export function ImprovementPage() {
  const { uid } = useSession().user
  const today = dayOf()
  const { data, error } = useLoaded(async () => {
    const [days, answers] = await Promise.all([loadDays(uid, addDays(today, 1 - WEEKS * PERIOD)), loadMyAnswers(uid, ANSWERS)])
    return { days, answers }
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />

  const now = periodTotals(data.days, today)
  const before = periodTotals(data.days, addDays(today, -PERIOD))
  const history = weeks(data.days, today, WEEKS)
  const changes = topicChanges(
    data.answers.map((a) => ({ subtopicId: a.subtopicId, correct: a.correct, at: a.at?.toMillis() ?? 0 })),
    new Date(`${addDays(today, 1 - PERIOD)}T00:00`).getTime(),
  )
  const exams = pastExams(data.answers).reverse()
  const rows: [string, string, string][] = [
    ['הצלחה', percent(now.correct, now.answered), percent(before.correct, before.answered)],
    ['שאלות ושלבים', formatPoints(now.answered), formatPoints(before.answered)],
    ['זמן תרגול', showMinutes(now.minutes), showMinutes(before.minutes)],
  ]
  const nowRate = successRate(now)
  const beforeRate = successRate(before)

  return (
    <>
      <h2>שבעת הימים האחרונים</h2>
      {nowRate !== null && beforeRate !== null && (
        <p className="ask">
          {nowRate > beforeRate
            ? `אחוז ההצלחה עלה ב־${nowRate - beforeRate} נקודות האחוז.`
            : nowRate < beforeRate
              ? `אחוז ההצלחה ירד ב־${beforeRate - nowRate} נקודות האחוז.`
              : 'אחוז ההצלחה לא השתנה.'}
        </p>
      )}
      <ul className="list">
        {rows.map(([name, current, previous]) => (
          <li key={name} className="row">
            <span>{name}</span>
            <span>
              <strong>{current}</strong>
              <small>בשבוע שלפניו: {previous}</small>
            </span>
          </li>
        ))}
      </ul>

      <h2>אחוז ההצלחה בכל שבוע</h2>
      <Bars
        label="אחוז ההצלחה בכל שבוע"
        bars={history.map((w, i) => ({
          id: w.end,
          label: i % 2 === (WEEKS - 1) % 2 ? short(w.from) : '',
          value: successRate(w) ?? 0,
          detail: `${short(w.from)} עד ${short(w.end)}: ${successRate(w) === null ? 'לא תרגלתם' : `${successRate(w)}% הצלחה, ${w.answered} שאלות, ${showMinutes(w.minutes)}`}`,
        }))}
      />

      <h2>לפי נושא</h2>
      {changes.length === 0 ? (
        <p className="muted">יופיע כאן נושא שעניתם בו לפחות שלוש פעמים בשבוע האחרון, ולפחות שלוש לפניו.</p>
      ) : (
        <ul className="list">
          {changes.map((c) => (
            <li key={c.subtopicId} className="row">
              <span>{findSubtopic(c.subtopicId)?.subtopic.title ?? c.subtopicId}</span>
              <small>
                מ־{c.before}% ל־{c.now}%
              </small>
            </li>
          ))}
        </ul>
      )}

      {exams.length > 0 && (
        <>
          <h2>מבחנים לדוגמה</h2>
          <ul className="list">
            {exams.map((e) => (
              <li key={e.id} className="row">
                <span>{showDay(dayOf(new Date(e.at)))}</span>
                <small>
                  {e.right} מתוך {e.total} נכונות
                </small>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
