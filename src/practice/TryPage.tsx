import { useState } from 'react'
import { topics } from '../../content/topics'
import { nextQuestion } from '../questions/engine'
import { QuestionCard } from './QuestionCard'
import { NEW_ATTEMPT } from './round'

const NO_SKINS = {}
const subtopic = topics[0]!.subtopics.find((s) => s.templates.some((t) => t.scene))!

/** שאלה לניסיון, בלי חשבון ובלי כיתה. שום דבר לא נשמר. back הוא המסך שממנו באו, כדי לא לאבד קישור הזמנה. */
export function TryPage({ back }: { back: string }) {
  const [question] = useState(() => nextQuestion(subtopic, 'easy')!)
  const [attempt, setAttempt] = useState(NEW_ATTEMPT)
  return (
    <div className="app">
      <main>
        <p className="crumb">
          <a href={`#/${back}`}>חזרה</a>
        </p>
        <h1>שאלה לניסיון</h1>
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
              <p>אהבתם? יש עוד הרבה שאלות, ועל כל תשובה נכונה מקבלים נקודות.</p>
              <a className="button primary" href={`#/${back}`}>
                להמשיך לאתר
              </a>
            </>
          }
        />
      </main>
    </div>
  )
}
