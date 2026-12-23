import { deleteField, doc, updateDoc } from 'firebase/firestore'
import { useState } from 'react'
import { items, KIND_NAMES, tierImage, type Item } from '../../content/items'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { formatPoints, gameState, ITEM_POINTS } from '../game/rules'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'

/** תת הנושא שנותן את הסקין, או undefined כשעוד אין בו שאלות */
export const sourceOf = (item: Item) => {
  const subtopic = item.subtopicId ? findSubtopic(item.subtopicId)?.subtopic : undefined
  return subtopic?.templates.length ? subtopic : undefined
}

export function SkinsPage() {
  const { user, profile } = useSession()
  const [error, setError] = useState<string | null>(null)
  const { items: owned, tiers } = gameState(profile.progress)
  const soon = items.filter((i) => !sourceOf(i))

  function choose(item: Item, on: boolean) {
    setError(null)
    updateDoc(doc(db, 'users', user.uid), { [`skins.${item.kind}`]: on ? item.id : deleteField() }).catch((e) =>
      setError(errorText(e)),
    )
  }

  return (
    <>
      <p className="muted">
        סקין משנה איך הכלי נראה בשאלות, ומוסיף {formatPoints(ITEM_POINTS)} נקודות. את חלקם עוד תגלו תוך כדי משחק.
      </p>
      {error && <p className="feedback wrong">{error}</p>}
      <ul className="collection">
        {items.map((item) => {
          const subtopic = sourceOf(item)
          if (!subtopic) return null
          const tier = owned.includes(item) ? tiers[item.id]! : null
          const image = Object.values(item.images ?? {})[0]
          return (
            <li key={item.id} data-tier={tier ?? 0}>
              {image && <img src={tierImage(image, tier ?? 1)} alt="" loading="lazy" />}
              <strong>{item.name}</strong>
              {tier ? (
                <>
                  <span className="tiers" role="img" aria-label={`דרגה ${tier} מתוך 3`}>
                    {'★'.repeat(tier)}
                    {'☆'.repeat(3 - tier)}
                  </span>
                  <small>{KIND_NAMES[item.kind]}</small>
                  {tier < 3 && (
                    <small>
                      לדרגה {tier + 1}: תפוח {tier === 1 ? 'ירוק' : 'אדום'} בכל השלבים של {subtopic.title}
                    </small>
                  )}
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={profile.skins?.[item.kind] === item.id}
                      onChange={(e) => choose(item, e.target.checked)}
                    />
                    להציג<span className="sr"> בשאלות: {item.name}</span>
                  </label>
                </>
              ) : (
                <small>עוד לא שלכם</small>
              )}
            </li>
          )
        })}
      </ul>
      {soon.length > 0 && <p className="muted">בקרוב: {soon.map((i) => i.name).join(', ')}.</p>}
    </>
  )
}
