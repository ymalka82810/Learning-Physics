import { titleOf } from '../game/awards'
import { useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { formatPoints, gameState } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { mastery } from '../practice/mastery'
import { DIFFICULTY_NAMES } from '../questions/types'
import { lastDays, minutesByHour, showMinutes, totals } from '../study/activity'
import { dayOf, showDay } from '../study/plan'
import { lastSeen, MEASURED_FROM, percent } from './activityText'
import { Bars } from './Bars'
import { answerDetails } from './answerText'
import { loadAnswers, loadClassStudents, loadDays, type ClassInfo, type SavedAnswer } from './data'
import { Tiles } from './Tiles'
import { useLoaded } from './useLoaded'
import { PageHead } from '../shared/PageHead'

const DAYS = 14
const ANSWERS = 20
const hourName = (h: number) => `${h}:00`

/** כל מה שהמנהל רואה על תלמיד אחד. מוצג תמיד, בלי קשר למה שהתלמיד בחר להראות לכיתה. */
export function StudentPage({ info, uid }: { info: ClassInfo; uid: string }) {
  const days = lastDays(dayOf(), DAYS)
  const { data, error } = useLoaded(async () => {
    // מהרשימה של הכיתה, כדי שתלמיד מכיתה אחרת לא ייפתח תחת השם של הכיתה הזאת
    const student = (await loadClassStudents(info.id)).find((s) => s.uid === uid)
    if (!student) return { student: null }
    const [activity, answers] = await Promise.all([loadDays(uid, days[0]!), loadAnswers(uid, ANSWERS)])
    return { student, activity, answers }
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  if (!data.student) return <p>התלמיד לא נמצא ב{info.name}.</p>

  const { student, activity, answers } = data
  const game = gameState(student.progress)
  const all = Object.values(activity)
  const recent = totals(all)
  const topics = Object.entries(student.progress).filter(([, p]) => p.answered > 0)
  return (
    <>
      <PageHead to={`admin/${info.id}/students`} place="כל התלמידים" title={student.name} />
      <p className="muted">נראה באתר: {lastSeen(student.lastActive)}</p>
      <p>
        <a className="button small" href={`#/messages/private/${info.id}/${uid}`}>
          לכתוב בפרטי
        </a>
      </p>
      <Tiles
        items={[
          ['דרגה', titleOf(game.level)],
          ['pts', formatPoints(game.points)],
          ['הצלחות', `${game.wins} מתוך ${game.wins + game.losses}`],
          ['הצלחה', percent(game.wins, game.wins + game.losses)],
        ]}
      />

      <h2>פעילות בשבועיים האחרונים</h2>
      {recent.minutes === 0 && recent.answered === 0 ? (
        <p>לא נרשם תרגול בשבועיים האחרונים.</p>
      ) : (
        <>
          <p>
            {showMinutes(recent.minutes)} של תרגול, {formatPoints(recent.answered)} שאלות ושלבים, הצלחה: {percent(recent.correct, recent.answered)}.
          </p>
          <h3>דקות תרגול בכל יום</h3>
          <Bars
            label="דקות תרגול בכל יום"
            bars={days.map((day, i) => {
              const t = totals([activity[day] ?? {}])
              return {
                id: day,
                label: (DAYS - 1 - i) % 3 === 0 ? showDay(day).split('.').slice(0, 2).join('.') : '',
                value: t.minutes,
                detail: `${showDay(day)}: ${showMinutes(t.minutes)}, ${t.answered} שאלות ושלבים, ${t.correct} הצליחו`,
              }
            })}
          />
          <h3>באילו שעות</h3>
          <Bars
            label="דקות תרגול בכל שעה ביממה"
            bars={minutesByHour(all).map((minutes, h) => ({
              id: String(h),
              label: h % 6 === 0 ? hourName(h) : '',
              value: minutes,
              detail: `בין ${hourName(h)} ל־${hourName((h + 1) % 24)}: ${showMinutes(minutes)} בשבועיים`,
            }))}
          />
        </>
      )}
      {days[0]! < MEASURED_FROM && <p className="muted">הפעילות נמדדת מ־{showDay(MEASURED_FROM)}.</p>}

      <h2>לפי נושא</h2>
      {topics.length === 0 && <p className="muted">אין תרגול עדיין.</p>}
      <ul className="list">
        {topics.map(([id, p]) => (
          <li key={id} className="row">
            <span>{findSubtopic(id)?.subtopic.title ?? id}</span>
            <small>
              {mastery(p).label}, {p.correct} מתוך {p.answered}
            </small>
          </li>
        ))}
      </ul>

      {answers.length > 0 && <h2>התשובות האחרונות</h2>}
      {answers.length > 0 && <p className="muted">לחיצה על תשובה מראה את השאלה ומה נענה.</p>}
      <div className="list">
        {answers.map((a) => (
          <Answer key={a.id} answer={a} />
        ))}
      </div>
    </>
  )
}

function Answer({ answer: a }: { answer: SavedAnswer }) {
  const [open, setOpen] = useState(false)
  // השאלה נבנית רק כשפותחים
  const details = open ? answerDetails(a) : null
  return (
    <details className="chapter-fold" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="row">
        <span>
          {findSubtopic(a.subtopicId)?.subtopic.title ?? a.subtopicId}
          <small>
            {DIFFICULTY_NAMES[a.difficulty]}, {lastSeen(a.at)}
          </small>
        </span>
        <small>
          {a.correct ? '✓ הצלחה' : '✗ ללא הצלחה'}
          {a.hintUsed && ', עם רמז'}
        </small>
      </summary>
      {details && (
        <div className="answer-details">
          {details.intro && <p>{details.intro}</p>}
          {details.lines.map((line, i) => (
            <p key={i}>
              {line.ask && <span>{line.ask}</span>}
              <small className={line.correct ? 'was-right' : 'was-wrong'}>
                נענה: <bdi>{line.given}</bdi>
                {line.correct ? ' ✓' : ' ✗'}
                {line.hint && ', עם רמז'}
              </small>
              {!line.correct && (
                <small>
                  הנכון: <bdi>{line.expected}</bdi>
                </small>
              )}
            </p>
          ))}
        </div>
      )}
    </details>
  )
}
