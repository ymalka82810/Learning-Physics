import { deleteField, doc, updateDoc } from 'firebase/firestore'
import { useState } from 'react'
import { items, KIND_NAMES, type Item } from '../../content/items'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { formatPoints, gameState, ITEM_POINTS, WINS_FOR_ITEM } from '../game/rules'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'

/** תת הנושא שנותן את הסקין, או undefined כשעוד אין בו שאלות */
const sourceOf = (item: Item) => {
  const subtopic = item.subtopicId ? findSubtopic(item.subtopicId)?.subtopic : undefined
  return subtopic?.templates.length ? subtopic : undefined
}

export function SkinsPage() {
  const { user, profile } = useSession()
  const [error, setError] = useState<string | null>(null)
  const owned = gameState(profile.progress).items
  const soon = items.filter((i) => !sourceOf(i))

  function choose(item: Item, on: boolean) {
    setError(null)
    updateDoc(doc(db, 'users', user.uid), { [`skins.${item.kind}`]: on ? item.id : deleteField() }).catch((e) =>
      setError(errorText(e)),
    )
  }

  return (
    <>
      <p className="muted">סקין משנה איך הכלי נראה בשאלות, ומוסיף {formatPoints(ITEM_POINTS)} נקודות.</p>
      {error && <p className="feedback wrong">{error}</p>}
      <ul className="list">
        {items.map((item) => {
          const subtopic = sourceOf(item)
          if (!subtopic) return null
          const has = owned.includes(item)
          const image = Object.values(item.images ?? {})[0]
          return (
            <li key={item.id} className="row">
              <span className="skin" data-owned={has}>
                {image && <img src={image} alt="" />}
                <span>
                  <strong>{item.name}</strong>
                  {has ? (
                    <small>{KIND_NAMES[item.kind]}</small>
                  ) : (
                    <a href={`#/practice/${subtopic.id}`}>
                      <small>
                        {profile.progress[subtopic.id]?.correct ?? 0} מתוך {WINS_FOR_ITEM} ניצחונות ב״{subtopic.title}״
                      </small>
                    </a>
                  )}
                </span>
              </span>
              {has && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={profile.skins?.[item.kind] === item.id}
                    onChange={(e) => choose(item, e.target.checked)}
                  />
                  להציג<span className="sr"> בשאלות: {item.name}</span>
                </label>
              )}
            </li>
          )
        })}
      </ul>
      {soon.length > 0 && <p className="muted">בקרוב: {soon.map((i) => i.name).join(', ')}.</p>}
    </>
  )
}
