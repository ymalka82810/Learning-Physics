import { useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { missionQuestion, missions, missionTemplate } from '../story/story'
import { QuestionCard } from './QuestionCard'
import { NEW_ATTEMPT } from './round'

const NO_SKINS = {}
const mission = missions[0]!
const { subtopic } = findSubtopic(mission.subtopicId)!

/** המשימה הראשונה בסיפור, לניסיון, בלי חשבון ובלי כיתה. שום דבר לא נשמר. back הוא המסך שממנו באו, כדי לא לאבד קישור הזמנה. */
export function TryPage({ back }: { back: string }) {
  const [question] = useState(() => missionQuestion(missionTemplate(mission, false)))
  const [attempt, setAttempt] = useState(NEW_ATTEMPT)
  return (
    <div className="app">
      <main>
        <p className="crumb">
          <a href={`#/${back}`}>חזרה</a>
        </p>
        <h1>{mission.title}</h1>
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
              <a className="button primary" href={`#/${back}`}>
                להמשיך בסיפור
              </a>
            </>
          }
        />
      </main>
    </div>
  )
}
