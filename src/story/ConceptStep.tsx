import { useMemo, useState } from 'react'
import { storyQuestions } from '../../content/story-questions'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { activeSkins } from '../game/rules'
import { extraOf } from '../understanding/logic'
import { Quiz } from '../understanding/Quiz'
import { allUnderstanding } from '../understanding/subtopic'
import { useAnswer } from '../understanding/useAnswer'
import type { Mission } from './mission'

/**
 * שאלת הבנה בין הסעיפים של שלב. עוברים אותה כדי להמשיך (אחרי שני ניסיונות ההסבר מוצג בכל מקרה),
 * והיא לא משנה את התפוחים. מי שכבר ענה עליה, כאן או בתרגול, לא פוגש אותה שוב.
 */
export function useConceptStep(mission: Mission) {
  const session = useSession()
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const { answer, saveError, party, closeParty } = useAnswer()
  const [planned] = useState(() => {
    const found = storyQuestions[mission.templateId]
    if (!found || extraOf(session.profile.progress).extra?.[found.itemId] !== undefined) return null
    return { after: found.after, item: allUnderstanding.find((i) => i.id === found.itemId)! }
  })
  if (!planned) return undefined
  return {
    index: planned.after,
    render: (onward: () => void) => (
      <section className="card">
        <h2>רגע, לפני שממשיכים</h2>
        {saveError && (
          <p className="feedback wrong" role="alert">
            {saveError}
          </p>
        )}
        <Quiz items={[planned.item]} single={onward} storageKey={`step/${session.user.uid}/${mission.templateId}`} skins={skins} onAnswer={answer} />
        {party && <Celebration title="כל הכבוד!" {...party} closeLabel="להמשיך" onClose={closeParty} />}
      </section>
    ),
  }
}
