import { useState } from 'react'
import { imageAt, items, KIND_NAMES, specialItems, tierName, type Item, type Tier } from '../../content/items'
import { findSubtopic } from '../../content/topics'
import { WORLDS } from '../../content/worlds'
import { useSession } from '../account/session'
import { isBoost, ownsSpecial, skinKey, waitingAwards } from '../game/awards'
import { activeSkins, formatPoints, ITEM_POINTS, SPECIAL_TIER, tiersOf } from '../game/rules'
import './awards.css'
import { useGifts } from './Gift'
import { SkinDialog } from './SkinDialog'

/** תת הנושא שנותן את הסקין, או undefined כשעוד אין בו שאלות */
export const sourceOf = (item: Item) => {
  const subtopic = item.subtopicId ? findSubtopic(item.subtopicId)?.subtopic : undefined
  return subtopic?.templates.length ? subtopic : undefined
}

export function SkinsPage() {
  const { profile } = useSession()
  const [open, setOpen] = useState<Item | null>(null)
  const tiers = tiersOf(profile)
  const shownSkins = activeSkins(profile)
  const gifts = useGifts()
  const soon = items.filter((i) => !sourceOf(i))
  // צבעים ושדרוגים שמחכים, שאין להם מקום משלהם באוסף
  const loose = waitingAwards(profile.progress, profile.awards, profile.skins).filter((key) => key.startsWith('paint:') || isBoost(key))

  const show = (item: Item, tier: Tier | null) => {
    if (gifts.waiting(skinKey(item.id)))
      return (
        <li key={item.id} data-tier={tier ?? 0}>
          {gifts.box(skinKey(item.id))}
        </li>
      )
    const path = Object.values(item.images ?? {})[0]
    const picture = path && <img src={imageAt(item, path, tier ?? 1)} alt="" loading="lazy" />
    if (!tier)
      return (
        <li key={item.id} data-tier={0}>
          {picture}
          <strong>{item.name}</strong>
          <small>עוד לא שלכם</small>
        </li>
      )
    return (
      <li key={item.id} data-tier={tier}>
        <button type="button" onClick={() => setOpen(item)}>
          {picture}
          <strong>{item.name}</strong>
          <span className="tier">{item.special ? 'מיוחד' : `רמת ${tierName(tier)}`}</span>
          <small>{shownSkins[item.kind]?.id === item.id ? `מוצג בשאלות ✓` : KIND_NAMES[item.kind]}</small>
        </button>
      </li>
    )
  }

  return (
    <>
      <p className="muted">
        סקין משנה איך הכלי נראה בשאלות, ומוסיף {formatPoints(ITEM_POINTS)} נקודות. נגעו בסקין שלכם כדי לראות אותו בגדול, לצבוע אותו ולהציג אותו.
      </p>
      {loose.length > 0 && (
        <ul className="collection">
          {loose.map((key) => (
            <li key={key}>{gifts.box(key)}</li>
          ))}
        </ul>
      )}
      <h2>{WORLDS[0]}</h2>
      <ul className="collection">{items.filter(sourceOf).map((item) => show(item, tiers[item.id] ?? null))}</ul>
      <h2>סקינים מיוחדים</h2>
      <p className="muted">סקין על כל סט קלפים שלם, ואחד על גביע העולם.</p>
      <ul className="collection">{specialItems.map((item) => show(item, ownsSpecial(profile, item.special!) ? SPECIAL_TIER : null))}</ul>
      {open && <SkinDialog key={open.id} item={open} onClose={() => setOpen(null)} />}
      {soon.length > 0 && <p className="muted">בקרוב: {soon.map((i) => i.name).join(', ')}.</p>}
    </>
  )
}
