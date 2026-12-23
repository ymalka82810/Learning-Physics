import { useState } from 'react'
import { formatPoints, gameState, type GameState } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { lastDays, showMinutes, totals, type Totals } from '../study/activity'
import { dayOf, showDay } from '../study/plan'
import { lastSeen, MEASURED_FROM, percent } from './activityText'
import { loadClassStudents, loadDays, type ClassInfo, type Student } from './data'
import { Tiles } from './Tiles'
import { useLoaded } from './useLoaded'

interface Row {
  student: Student
  game: GameState
  week: Totals
}

const seen = (r: Row) => r.student.lastActive?.toMillis() ?? 0
const ORDERS = {
  seen: { name: 'פעילות אחרונה', compare: (a: Row, b: Row) => seen(b) - seen(a) },
  name: { name: 'שם', compare: (a: Row, b: Row) => a.student.name.localeCompare(b.student.name, 'he') },
  minutes: { name: 'זמן תרגול השבוע', compare: (a: Row, b: Row) => b.week.minutes - a.week.minutes },
  rate: { name: 'אחוז הצלחה', compare: (a: Row, b: Row) => (b.game.rate ?? -1) - (a.game.rate ?? -1) },
  points: { name: 'נקודות', compare: (a: Row, b: Row) => b.game.points - a.game.points },
}
type Order = keyof typeof ORDERS

/** כל תלמידי הכיתה, עם הפעילות שלהם בשבעת הימים האחרונים. */
export function StudentsTab({ info }: { info: ClassInfo }) {
  const from = lastDays(dayOf(), 7)[0]!
  const [order, setOrder] = useState<Order>('seen')
  const { data, error } = useLoaded(async () => {
    const students = await loadClassStudents(info.id)
    return Promise.all(
      students.map(async (student): Promise<Row> => ({ student, game: gameState(student.progress), week: totals(Object.values(await loadDays(student.uid, from))) })),
    )
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  if (data.length === 0) return <p className="muted">עוד לא הצטרפו תלמידים ל{info.name}.</p>
  const sum = (key: keyof Totals) => data.reduce((all, r) => all + r.week[key], 0)
  const active = data.filter((r) => r.week.minutes > 0 || r.week.answered > 0).length
  return (
    <>
      <h2>שבעת הימים האחרונים</h2>
      <Tiles
        items={[
          ['תרגלו', `${active} מתוך ${data.length}`],
          ['זמן תרגול יחד', showMinutes(sum('minutes'))],
          ['שאלות ושלבים', formatPoints(sum('answered'))],
          ['הצלחה', percent(sum('correct'), sum('answered'))],
        ]}
      />
      {from < MEASURED_FROM && <p className="muted">הפעילות נמדדת מ־{showDay(MEASURED_FROM)}. מה שהיה לפני כן מופיע רק בסיכום של כל תלמיד.</p>}
      <h2>התלמידים</h2>
      <Picker label="לסדר לפי" value={order} options={Object.entries(ORDERS).map(([value, { name }]) => ({ value: value as Order, name }))} onChange={setOrder} />
      <ul className="list">
        {[...data].sort(ORDERS[order].compare).map(({ student, game, week }) => (
          <li key={student.uid}>
            <a className="row" href={`#/admin/${info.id}/student/${student.uid}`}>
              <span>
                <strong>{student.name}</strong>
                <small>נראה באתר: {lastSeen(student.lastActive)}</small>
                <small>
                  השבוע: {showMinutes(week.minutes)}, {formatPoints(week.answered)} שאלות ושלבים
                </small>
              </span>
              <span className="student-side">
                <strong>{game.rate === null ? 'אין תשובות' : `${game.rate}%`}</strong>
                <small>{formatPoints(game.points)} נק׳</small>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="muted">האחוז הוא ההצלחה בכל השאלות והשלבים מאז ההצטרפות. לחיצה על תלמיד פותחת את כל הפירוט.</p>
    </>
  )
}
