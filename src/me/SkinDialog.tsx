import { titleOf } from '../game/awards'
import { deleteField, doc, updateDoc } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { canPaint, imageAt, KIND_NAMES, sourcesOf, TIER_NAMES, tierName, type Item, type Tier } from '../../content/items'
import { paints, RANKS_PER_PAINT, swatch } from '../../content/paints'
import { WORLD_FRAME } from '../../content/frames'
import { useSession } from '../account/session'
import { activeSkins, gameState, itemWins, ownsPaint, PLAIN_LOOK, SPECIAL_TIER, TIER_WINS, tiersOf, TOP_TIER, WINS_FOR_ITEM } from '../game/rules'
import { errorText } from '../shared/errors'
import { db } from '../shared/firebase'
import { sourceNames } from './Gift'
import { SkinView } from './SkinView'

/** סקין שכבר הושג, בגדול: כל הרמות שלו, הצבע המיוחד, והאם להציג אותו בשאלות */
export function SkinDialog({ item, onClose }: { item: Item; onClose: () => void }) {
  const { user, profile } = useSession()
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState<string | null>(null)
  const mine = tiersOf(profile)[item.id] ?? SPECIAL_TIER
  const [shown, setShown] = useState<Tier>(mine)
  const paint = canPaint(item) ? profile.skins?.paints?.[item.id] : undefined
  const own = ownsPaint(profile, paint) ? paint : undefined
  const path = Object.values(item.images ?? {})[0]!
  useEffect(() => {
    dialog.current?.showModal()
    // הרמה והצבע הנוכחיים נראים גם כשהשורה ארוכה מהמסך
    for (const el of dialog.current?.querySelectorAll('[aria-pressed="true"]') ?? []) el.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [])

  const save = (field: string, value: unknown) => {
    setError(null)
    updateDoc(doc(db, 'users', user.uid), { [`skins.${field}`]: value ?? deleteField() }).catch((e) => setError(errorText(e)))
  }
  // הרמה הבאה לפי התשובות. שדרוג על גביע פרק מתווסף עליה
  const answered = gameState(profile.progress).tiers[item.id] ?? 1
  return (
    <dialog ref={dialog} className="skin-dialog" aria-label={item.name} onClose={onClose}>
      <h2>{item.name}</h2>
      <SkinView item={item} tier={shown} paint={own} />
      <p>
        {item.special
          ? item.special.startsWith('class:')
            ? 'קיבלתם אותו על יעד של המטע הכיתתי.'
            : item.special === WORLD_FRAME
            ? 'קיבלתם אותו על גביע העולם.'
            : 'קיבלתם אותו על סט קלפים שלם.'
          : `קיבלתם אותו על ${WINS_FOR_ITEM} תשובות נכונות ${sourcesOf(item).length > 1 ? 'בנושאים' : 'בנושא'}: ${sourceNames(item)}.`}
      </p>
      <p className="muted">{item.special ? `סקין מיוחד · ${KIND_NAMES[item.kind]}` : shown === mine ? `רמת ${tierName(shown)}, הרמה שלכם` : `כך הוא נראה ברמת ${tierName(shown)}`}</p>
      {!item.special && (
        <>
          <div className="skin-tiers" role="group" aria-label="רמות">
            {TIER_NAMES.map((name, i) => {
              const tier = (i + 1) as Tier
              return (
                <button key={name} type="button" aria-pressed={shown === tier} data-owned={tier <= mine} onClick={() => setShown(tier)}>
                  <img src={imageAt(item, path, tier)} alt="" />
                  <small>{name}</small>
                </button>
              )
            })}
          </div>
          {mine < TOP_TIER && (
            <p>
              לרמת {tierName((mine + 1) as Tier)}: עוד {TIER_WINS[answered as number]! - itemWins(profile.progress, item)} תשובות נכונות {sourcesOf(item).length > 1 ? 'בנושאים' : 'בנושא'}: {sourceNames(item)}
            </p>
          )}
        </>
      )}
      {canPaint(item) && (
        <>
          <h3>צבע</h3>
          <div className="skin-paints" role="group" aria-label="צבע">
            <button type="button" aria-pressed={!own} onClick={() => save(`paints.${item.id}`, undefined)}>
              <i className="plain" />
              <small>מקורי</small>
            </button>
            {paints.map((p) => {
              const open = ownsPaint(profile, p.id)
              return (
                <button key={p.id} type="button" disabled={!open} aria-pressed={own === p.id} onClick={() => save(`paints.${item.id}`, p.id)}>
                  <i style={{ background: swatch(p) }} />
                  <small>{open ? p.name : titleOf(p.id * RANKS_PER_PAINT)}</small>
                </button>
              )
            })}
          </div>
        </>
      )}
      {error && <p className="feedback wrong">{error}</p>}
      <label className="check">
        <input type="checkbox" checked={activeSkins(profile)[item.kind]?.id === item.id} onChange={(e) => save(item.kind, e.target.checked ? item.id : PLAIN_LOOK)} />
        להציג בשאלות
      </label>
      <div className="actions">
        <button className="button primary" onClick={() => dialog.current?.close()}>
          סגירה
        </button>
      </div>
    </dialog>
  )
}
