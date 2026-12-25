import { doc, FieldPath, updateDoc } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { items, sourcesOf, type Item } from '../../content/items'
import { findSubtopic } from '../../content/topics'
import { chapters } from '../../content/story'
import { skills } from '../../content/understanding/skills'
import { useSession } from '../account/session'
import { CARDS } from '../game/awards'
import '../game/celebration.css'
import { confetti } from '../game/confetti'
import { formatPoints, ITEM_POINTS, WINS_FOR_ITEM } from '../game/rules'
import { db } from '../shared/firebase'
import { CardView, TrophyArt } from './Award'
import './awards.css'

/** המתנה מבלנדר (art/render_awards.py): עומדת סגורה, וב־opening המכסה עף */
export function GiftBox({ opening }: { opening?: boolean }) {
  return <span className={opening ? 'gift-box opening' : 'gift-box'} style={{ backgroundImage: 'url(awards/gift.webp)' }} aria-hidden="true" />
}

/** כמה זמן המכסה עף לפני שהפרס מופיע, במילישניות */
const UNWRAP_MS = 1000

/**
 * מתנות שמחכות באוסף: box מחזיר את הקופסה שבמקום הפרס, ו־dialog את חלון הפתיחה.
 * החלון שייך לעמוד ולא לקופסה, כי ברגע הפתיחה הקופסה מוחלפת בפרס
 */
export function useGifts() {
  const saved = useSession().profile.awards
  const [open, setOpen] = useState<string | null>(null)
  return {
    waiting: (award: string) => saved?.[award] === false,
    box: (award: string) => (
      <button type="button" className="gift" onClick={() => setOpen(award)}>
        <GiftBox />
        <strong>מתנה מחכה לכם</strong>
      </button>
    ),
    dialog: open && <GiftDialog key={open} award={open} onClose={() => setOpen(null)} />,
  }
}

/** שמות תתי הנושאים שמקדמים את הסקין */
export const sourceNames = (item: Item) =>
  sourcesOf(item)
    .map((id) => findSubtopic(id)?.subtopic.title)
    .filter(Boolean)
    .join(', ')

/** מה יש במתנה: הכותרת, הציור, השם ועל מה היא ניתנה. null למפתח שכבר אין לו פרס */
function contentsOf(award: string) {
  const [kind, id, level] = award.split(':')
  if (kind === 'trophy') {
    const chapter = chapters.findIndex((c) => c.land === id)
    if (chapter < 0) return null
    const gold = level === 'gold'
    return {
      title: gold ? 'גביע זהב!' : 'גביע חדש!',
      art: <TrophyArt chapter={chapter} trophy={gold ? 'gold' : 'done'} intro />,
      name: chapters[chapter]!.title,
      why: gold ? 'על שלושה תפוחים בכל שלבי הפרק' : 'על תפוח בכל שלבי הפרק',
      page: '#/me/awards',
    }
  }
  if (kind === 'card') {
    const card = CARDS.find((c) => c.skillId === id)
    if (!card) return null
    const skill = skills.find((s) => s.id === id)
    return {
      title: 'קלף חדש!',
      art: <CardView card={card} intro />,
      name: `קלף ${card.name}`,
      why: skill ? `על כל שאלות ההבנה בנושא ״${skill.title}״` : '',
      page: '#/me/awards',
    }
  }
  const item = items.find((i) => i.id === id)
  if (kind !== 'skin' || !item) return null
  const image = Object.values(item.images ?? {})[0]
  return {
    title: 'סקין חדש!',
    art: image ? <img className="skin-turn" src={image} alt="" /> : null,
    name: item.name,
    why: `על ${WINS_FOR_ITEM} תשובות נכונות ${sourcesOf(item).length > 1 ? 'בנושאים' : 'בנושא'}: ${sourceNames(item)}. ועוד ${formatPoints(ITEM_POINTS)} נקודות`,
    page: '#/me/skins',
  }
}

/** קודם מתנה סגורה. לחיצה עליה פותחת, והפרס יוצא בסיבוב. מי שסוגר לפני כן ימצא אותה באוסף */
export function GiftDialog({ award, onClose }: { award: string; onClose: (opened: boolean) => void }) {
  const { uid } = useSession().user
  const [open, setOpen] = useState(false)
  const [opening, setOpening] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const contents = contentsOf(award)

  useEffect(() => {
    if (contents) dialog.current?.showModal()
    else onClose(true)
  }, [])

  useEffect(() => {
    if (!open || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const party = confetti(canvas.current!)
    // כשהסיבוב נעצר
    const timer = window.setTimeout(() => {
      party.burst(innerWidth * 0.2, innerHeight / 2, 70)
      party.burst(innerWidth * 0.8, innerHeight / 2, 70)
      navigator.vibrate?.([40, 60, 90])
    }, 1300)
    return () => {
      clearTimeout(timer)
      party.stop()
    }
  }, [open])

  if (!contents) return null

  useEffect(() => {
    if (!opening) return
    const timer = window.setTimeout(() => setOpen(true), UNWRAP_MS)
    return () => clearTimeout(timer)
  }, [opening])

  function unwrap() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setOpen(true)
    else {
      setOpening(true)
      navigator.vibrate?.(35)
    }
    // בלי רשת הכתיבה נשמרת במכשיר ונשלחת אחר כך. אם נדחתה, המתנה פשוט נשארת באוסף
    updateDoc(doc(db, 'users', uid), new FieldPath('awards', award), true).catch(console.error)
  }

  const close = () => dialog.current?.close()
  const title = open ? contents.title : 'יש לכם מתנה!'
  return (
    <dialog ref={dialog} className="party new-award" aria-label={title} onClose={() => onClose(open || opening)}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="party-card">
        <h2 className="party-title">{title}</h2>
        {open ? (
          <>
            <div className="award-stage">{contents.art}</div>
            <p>
              <strong>{contents.name}</strong>
              <br />
              {contents.why}
            </p>
            <div className="actions">
              <a className="button" href={contents.page} onClick={close}>
                לאוסף שלי
              </a>
              <button className="button primary" onClick={close}>
                להמשיך
              </button>
            </div>
          </>
        ) : (
          <>
            <button type="button" className="gift" onClick={unwrap} disabled={opening} autoFocus>
              <GiftBox opening={opening} />
              <span>{opening ? 'נפתחת…' : 'לחצו לפתוח'}</span>
            </button>
            <div className="actions">
              <button className="button" onClick={close} disabled={opening}>
                אחר כך
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
