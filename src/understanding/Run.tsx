import { useMemo, useState, type ReactNode } from 'react'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { activeSkins } from '../game/rules'
import { type Credit } from './logic'
import { Quiz } from './Quiz'
import type { Item } from './types'
import { useAnswer } from './useAnswer'
import './understanding.css'

/** כמה שאלות הבנה בזו אחר זו, עם שמירה, ובסוף הכפתורים של המסך. קלף שהושלם מגיע במתנה (src/me/NewAward.tsx) */
export function Run({ items, storageKey, end }: { items: Item[]; storageKey: string; end: (credits: Credit[], again: () => void) => ReactNode }) {
  const session = useSession()
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const { answer, saveError, party, closeParty } = useAnswer()
  const [round, setRound] = useState(0)
  return (
    <>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <Quiz
        key={round}
        items={items}
        storageKey={storageKey}
        skins={skins}
        onAnswer={answer}
        end={(credits) => (
          <section>
            <p className="ask">
              עניתם נכון על {credits.filter((c) => c > 0).length} מתוך {credits.length} שאלות.
            </p>
            {end(credits, () => setRound(round + 1))}
          </section>
        )}
      />
      {party && <Celebration title="כל הכבוד!" {...party} closeLabel="להמשיך" onClose={closeParty} />}
    </>
  )
}
