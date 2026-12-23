import { useState } from 'react'
import { useSession } from '../account/session'
import { gameState, type GameState } from '../game/rules'
import { addUnderstood } from '../practice/mastery'
import { saveProgress } from '../practice/save'
import { errorText } from '../shared/errors'
import { countAnswer } from '../study/activity'
import { EXTRA_KEY, extraOf, withAnswer, type Credit } from './logic'
import type { Item } from './types'

/** שומר תשובה לשאלת הבנה: הנקודות (פעם אחת), והסטטיסטיקה של תת הנושא שלה */
export function useAnswer() {
  const session = useSession()
  const { uid } = session.user
  const { progress } = session.profile
  const [party, setParty] = useState<{ before: GameState; after: GameState } | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  function answer(item: Item, credit: Credit) {
    countAnswer(uid, credit > 0)
    const failed = (e: unknown) => setSaveError(`ההתקדמות לא נשמרה. ${errorText(e) ?? ''}`)
    saveProgress(uid, item.subtopicId, addUnderstood(progress[item.subtopicId], credit === 1)).catch(failed)
    const old = extraOf(progress)
    const next = withAnswer(old, item.id, credit)
    if (next === old) return
    const change = { before: gameState(progress), after: gameState({ ...progress, [EXTRA_KEY]: next }) }
    if (change.after.level > change.before.level) setParty(change)
    saveProgress(uid, EXTRA_KEY, next).catch(failed)
  }

  return { answer, saveError, party, closeParty: () => setParty(null) }
}
