import { useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { missionQuestion, missions } from '../story/story'
import { QuestionCard } from './QuestionCard'
import { NEW_ATTEMPT } from './round'
import { PageHead } from '../shared/PageHead'

const NO_SKINS = {}
const mission = missions[0]!
const { subtopic } = findSubtopic(mission.subtopicId)!

/** השלב הראשון במפה, לניסיון, בלי חשבון ובלי כיתה. שום דבר לא נשמר. back הוא המסך שממנו באו, כדי לא לאבד קישור הזמנה. */
export function TryPage({ back }: { back: string }) {
  const [question] = useState(() => missionQuestion(mission))
  const [attempt, setAttempt] = useState(NEW_ATTEMPT)
  return (
    <div className="app">
      <main>
        <PageHead to={back || 'story'} title={mission.title} />
        {mission.event.map((text) => (
          <p key={text}>{text}</p>
        ))}
        <QuestionCard
          guest
          question={question}
          subtopic={subtopic}
          skins={NO_SKINS}
          attempt={attempt}
          onAttempt={setAttempt}
          onFinish={() => {}}
          after={
            <>
              <p>הסיפור רק מתחיל. נכנסים, ויוצאים עם השיירה לדרך.</p>
              <a className="button primary" href={`#/${back || 'story'}`}>
                להמשיך לסיפור
              </a>
            </>
          }
        />
      </main>
    </div>
  )
}
