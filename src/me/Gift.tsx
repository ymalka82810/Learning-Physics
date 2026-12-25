import { doc, FieldPath, updateDoc } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { items } from '../../content/items'
import { chapters } from '../../content/story'
import { findSubtopic } from '../../content/topics'
import { skills } from '../../content/understanding/skills'
import { useSession } from '../account/session'
import { CARDS } from '../game/awards'
import '../game/celebration.css'
import { confetti } from '../game/confetti'
import { formatPoints, ITEM_POINTS, WINS_FOR_ITEM } from '../game/rules'
import { db } from '../shared/firebase'
import { CardView, TrophyArt } from './Award'
import './awards.css'

export function GiftBox() {
  return (
    <svg className="gift-box" viewBox="0 0 100 100" aria-hidden="true">
      <rect className="box" x="16" y="44" width="68" height="48" rx="4" />
      <rect className="ribbon" x="43" y="44" width="14" height="48" />
      <rect className="lid" x="10" y="30" width="80" height="18" rx="4" />
      <rect className="ribbon" x="43" y="30" width="14" height="18" />
      <path className="ribbon" d="M50 30C40 8 18 12 26 24C30 30 42 30 50 30C58 30 70 30 74 24C82 12 60 8 50 30Z" />
    </svg>
  )
}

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
  const subtopic = item.subtopicId ? findSubtopic(item.subtopicId)?.subtopic : undefined
  return {
    title: 'סקין חדש!',
    art: image ? <img className="skin-turn" src={image} alt="" /> : null,
    name: item.name,
    why: `על ${WINS_FOR_ITEM} תשובות נכונות${subtopic ? ` ב${subtopic.title}` : ''}, ועוד ${formatPoints(ITEM_POINTS)} נקודות`,
    page: '#/me/skins',
  }
}

/** קודם מתנה סגורה. לחיצה עליה פותחת, והפרס יוצא בסיבוב. מי שסוגר לפני כן ימצא אותה באוסף */
export function GiftDialog({ award, onClose }: { award: string; onClose: (opened: boolean) => void }) {
  const { uid } = useSession().user
  const [open, setOpen] = useState(false)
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

  function unwrap() {
    setOpen(true)
    // בלי רשת הכתיבה נשמרת במכשיר ונשלחת אחר כך. אם נדחתה, המתנה פשוט נשארת באוסף
    updateDoc(doc(db, 'users', uid), new FieldPath('awards', award), true).catch(console.error)
  }

  const close = () => dialog.current?.close()
  const title = open ? contents.title : 'יש לכם מתנה!'
  return (
    <dialog ref={dialog} className="party new-award" aria-label={title} onClose={() => onClose(open)}>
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
            <button type="button" className="gift" onClick={unwrap} autoFocus>
              <GiftBox />
              <span>לחצו לפתוח</span>
            </button>
            <div className="actions">
              <button className="button" onClick={close}>
                אחר כך
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
