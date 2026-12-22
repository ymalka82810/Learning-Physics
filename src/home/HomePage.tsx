import { findSubtopic, topics } from '../../content/topics'
import { useSession } from '../account/session'
import { LevelCard } from '../game/ClassPage'
import { gameState } from '../game/rules'
import { mastery } from '../practice/mastery'
import { DIFFICULTY_NAMES, type Difficulty } from '../questions/types'

export function HomePage({ unseen, waiting }: { unseen: number; waiting: number }) {
  const { profile, role } = useSession()
  const last = profile.lastPractice
  const found = last && findSubtopic(last.subtopicId)
  const firstOpen = topics.flatMap((t) => t.subtopics).find((s) => s.templates.length > 0)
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
        הכיתה, הסטטיסטיקות והסקינים
      </a>
      <h2>ההתקדמות שלי</h2>
      <ProgressList />
    </>
  )
}

/** שליטה בכל תת נושא שכבר יש בו שאלות. */
export function ProgressList() {
  const { profile } = useSession()
  return (
    <ul className="list">
      {topics.flatMap((topic) =>
        topic.subtopics
          .filter((s) => s.templates.length > 0)
          .map((s) => {
            const m = mastery(profile.progress[s.id])
            return (
              <li key={s.id}>
                <a className="row" href={`#/practice/${s.id}`}>
                  <span>
                    <strong>{s.title}</strong>
                    <small>{topic.title}</small>
                  </span>
                  <span className="mastery">
                    <small>{m.label}</small>
                    <span className="meter" data-level={m.level}>
                      <i style={{ width: `${m.ratio * 100}%` }} />
                    </span>
                  </span>
                </a>
              </li>
            )
          }),
      )}
    </ul>
  )
}
