import { findSubtopic, topics } from '../../content/topics'
import { useSession } from '../account/session'
import { LevelCard } from '../game/ClassPage'
import { gameState } from '../game/rules'
import { nextSubtopic } from '../practice/round'
import { DIFFICULTY_NAMES, type Difficulty } from '../questions/types'

export function HomePage({ unseen, waiting }: { unseen: number; waiting: number }) {
  const { profile, role } = useSession()
  const last = profile.lastPractice
  const found = last && findSubtopic(last.subtopicId)
  const firstOpen = topics.flatMap((t) => t.subtopics).find((s) => s.templates.length > 0)
  const next = found && nextSubtopic(profile.progress, found.subtopic.id)
  const target = found ? `practice/${found.subtopic.id}/${last.difficulty}` : `practice/${firstOpen?.id ?? ''}`

  return (
    <>
      <h1>שלום, {profile.name.split(' ')[0]}</h1>
      <a className="continue" href={`#/${target}`}>
        <strong>{found ? 'להמשיך מאיפה שעצרתי' : 'להתחיל לתרגל'}</strong>
        <span>
          {found
            ? `${found.topic.title}: ${found.subtopic.title}, רמה ${DIFFICULTY_NAMES[last.difficulty as Difficulty]}`
            : firstOpen?.title}
        </span>
      </a>
      {unseen > 0 && (
        <a className="notice" href="#/messages">
          {unseen === 1 ? 'קיבלת תשובה לפנייה שלך' : `קיבלת תשובות ל־${unseen} פניות`}
        </a>
      )}
      {waiting > 0 && (
        <a className="notice" href="#/admin">
          {waiting === 1 ? 'פנייה חדשה מחכה למענה' : `${waiting} פניות חדשות מחכות למענה`}
        </a>
      )}
      {role?.role === 'head' && (
        <a className="notice" href="#/admin/classes">
          הכיתות שלי: פתיחת כיתה והזמנת תלמידים
        </a>
      )}
      <h2>הנקודות שלי</h2>
      <LevelCard game={gameState(profile.progress)} />
      <a className="button" href="#/class">
        הסקינים והכיתה
      </a>
      {next && (
        <>
          <h2>הנושא הבא</h2>
          <div className="list">
            <a className="row" href={`#/practice/${next.id}`}>
              <strong>{next.title}</strong>
              <small>להתחיל מההסבר</small>
            </a>
          </div>
        </>
      )}
      <p className="muted">
        בקרוב: <a href="#/story">סטורי מוד</a>, מסע דרך כל הנושאים.
      </p>
    </>
  )
}
