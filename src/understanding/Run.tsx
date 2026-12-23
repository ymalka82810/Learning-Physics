import { useMemo, useState, type ReactNode } from 'react'
import { useSession } from '../account/session'
import { Celebration } from '../game/Celebration'
import { CARDS, hasCard } from '../game/awards'
import { activeSkins } from '../game/rules'
import { CardView } from '../me/AwardsPage'
import { skills } from '../../content/understanding/skills'
import { extraOf, type Credit } from './logic'
import { Quiz } from './Quiz'
import type { Item } from './types'
import { useAnswer } from './useAnswer'
import './understanding.css'

/** כמה שאלות הבנה בזו אחר זו, עם שמירה, ובסוף הקלפים שהושלמו והכפתורים של המסך */
export function Run({ items, storageKey, end }: { items: Item[]; storageKey: string; end: (credits: Credit[], again: () => void) => ReactNode }) {
  const session = useSession()
  const { progress } = session.profile
  const skins = useMemo(() => activeSkins(session.profile), [session.profile])
  const { answer, saveError, party, closeParty } = useAnswer()
  const [round, setRound] = useState(0)
  /** קלפים של נושאים שיש מהם שאלה בסבב, והם הושלמו */
  const cards = CARDS.filter(
    (card) => hasCard(progress, card) && skills.find((s) => s.id === card.skillId)!.items.some((i) => items.some((j) => j.id === i.id)),
  )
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
        note={(item) => (extraOf(progress).extra?.[item.id] === undefined ? '' : 'על השאלה הזאת כבר קיבלתם את הנקודות. עכשיו לתרגול.')}
        end={(credits) => (
          <section>
            {cards.map((card) => (
              <CardView key={card.skillId} card={card} />
            ))}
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
