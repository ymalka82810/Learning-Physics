import { doc, FieldPath, increment, updateDoc } from 'firebase/firestore'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { imageAt, items, sourcesOf, specialItems, tierName, type Item, type Tier } from '../../content/items'
import { findSubtopic } from '../../content/topics'
import { chapters } from '../../content/story'
import { skills } from '../../content/understanding/skills'
import { useSession } from '../account/session'
import { achievements, hiddenAchievements, MEDALS, type Medal } from '../../content/achievements'
import { setFrame } from '../../content/frames'
import { paints, RANKS_PER_PAINT, swatch } from '../../content/paints'
import { allCards, scientists, type ScientistCard } from '../../content/scientists'
import { WORLDS } from '../../content/worlds'
import { cardKey, cardsLeft, completesSet, drawCards, isBoost, isRare, isTicket, upgradable, waitingAwards } from '../game/awards'
import '../game/celebration.css'
import { confetti } from '../game/confetti'
import { formatPoints, ITEM_POINTS, tiersOf, WINS_FOR_ITEM } from '../game/rules'
import { db } from '../shared/firebase'
import { CardView, FaceDown, MedalArt, TrophyArt, WorldTrophyArt } from './Award'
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
  const { awards: saved, progress } = useSession().profile
  const [open, setOpen] = useState<string | null>(null)
  return {
    waiting: (award: string) => saved?.[award] === false,
    /** הכרטיסים שמחכים לבחירת קלף */
    tickets: waitingAwards(progress, saved).filter(isTicket),
    open: setOpen,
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
  if (kind === 'world')
    return {
      title: 'גביע העולם!',
      art: <WorldTrophyArt owned intro />,
      name: WORLDS[0],
      why: 'על גביע בכל הפרקים של העולם. קיבלתם גם מסגרת לתמונה, וסקין שאי אפשר להשיג בדרך אחרת: קטר המצפה',
      page: '#/me/awards',
    }
  if (kind === 'card') {
    const card = allCards.find((c) => c.id === id)
    if (!card) return null
    const skill = skills.find((s) => s.id === card.skillId)
    const met = card.kind === 'first'
    return {
      title: met ? `${card.name} מצטרף למסע!` : 'קלף חדש!',
      art: <CardView card={card} intro />,
      name: `קלף ${card.name}`,
      why: met ? 'הגעתם לנושא שלו. עוד ארבעה קלפים שלו מחכים לכם' : skill ? `על כל שאלות ההבנה בנושא ״${skill.title}״` : '',
      page: '#/me/awards',
    }
  }
  if (kind === 'ach') {
    const secret = hiddenAchievements.find((a) => a.id === id)
    const known = achievements.find((a) => a.id === id)
    if (!secret && !known) return null
    const medal = Number(level) as Medal
    const extra = secret || medal > 1 ? ` ועל זה מגיע לכם גם קלף נדיר${medal === 3 ? ', ומסגרת שמש הזהב לתמונה' : ''}.` : ''
    return {
      title: secret ? 'הישג נסתר!' : `מדליית ${MEDALS[medal - 1]}!`,
      art: <MedalArt id={id!} medal={secret ? undefined : medal} intro />,
      name: (secret ?? known)!.name,
      why: `${secret ? secret.why : known!.targets[medal - 1] === 1 && known!.one ? known!.one : `${known!.targets[medal - 1]} ${known!.what}`}.${extra}`,
      page: '#/me/achievements',
    }
  }
  const paint = kind === 'paint' && paints.find((p) => p.id === Number(id))
  if (paint)
    return {
      title: 'צבע חדש לסקינים!',
      art: <span className="paint-drop" style={{ background: swatch(paint) }} />,
      name: paint.name,
      why: `הגעתם לדרגה ${paint.id * RANKS_PER_PAINT}. בחרו באוסף איזה סקין לצבוע`,
      page: '#/me/skins',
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

/** הפתיחה המתאימה לפרס */
export const GiftDialog = (props: { award: string; onClose: (opened: boolean) => void }) =>
  isBoost(props.award) ? <BoostDialog {...props} /> : isTicket(props.award) ? <TicketDialog {...props} /> : <AwardDialog {...props} />

/** החלון שבו נפתח פרס, ומעליו קונפטי כש־open */
function GiftFrame({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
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
  return (
    <dialog ref={dialog} className="party new-award" aria-label={title} onClose={onClose}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="party-card">
        <h2 className="party-title">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}

const closeDialog = (e: { currentTarget: Element }) => e.currentTarget.closest('dialog')?.close()

/** כשיש הרבה מתנות יחד: הודעה אחת, והן מחכות באוסף */
export const GiftPile = ({ count, onClose }: { count: number; onClose: () => void }) => (
  <GiftFrame title={`${count} מתנות מחכות לכם!`} open={false} onClose={onClose}>
    <div className="gift">
      <GiftBox />
    </div>
    <p>פותחים אותן באזור שלכם, מתי שרוצים.</p>
    <div className="actions">
      <a className="button primary" href="#/me" onClick={closeDialog}>
        לאזור שלי
      </a>
      <button className="button" onClick={closeDialog}>
        אחר כך
      </button>
    </div>
  </GiftFrame>
)

/** כמה קלפים הפוכים מציעים אחרי שלב בונוס */
const OFFERED = 3

/** כרטיס: אחרי שלב בונוס בוחרים אחד משלושה קלפים הפוכים, ועל דרגה נפתחת חבילה עם קלף אחד */
function TicketDialog({ award, onClose }: { award: string; onClose: (opened: boolean) => void }) {
  const session = useSession()
  const { uid } = session.user
  const { progress, awards } = session.profile
  const pick = award.startsWith('pick:')
  const rare = isRare(award)
  const [offered] = useState(() => drawCards(cardsLeft(progress, awards, rare), pick ? OFFERED : 1))
  const [card, setCard] = useState<ScientistCard | null>(null)
  const [full, setFull] = useState(false)

  function take(chosen: ScientistCard) {
    setFull(completesSet(progress, awards, chosen))
    setCard(chosen)
    // הקלף והכרטיס נשמרים יחד, ולכן אי אפשר לקבל קלף פעמיים על אותו כרטיס
    updateDoc(doc(db, 'users', uid), new FieldPath('awards', award), true, new FieldPath('awards', cardKey(chosen)), true).catch(console.error)
  }

  const prize = card && specialItems.find((i) => i.special === setFrame(scientists.find((s) => s.cards.includes(card))!.id))
  useEffect(() => {
    if (!offered.length) onClose(true)
  }, [])
  if (!offered.length) return null
  const title = card ? (full ? `הסט של ${card.name} שלם!` : rare ? 'קלף נדיר!' : 'קלף חדש!') : pick ? 'בחרו קלף' : rare ? 'קלף נדיר מחכה!' : 'חבילה על הדרגה!'
  return (
    <GiftFrame title={title} open={!!card} onClose={() => onClose(!!card)}>
      {card ? (
        <>
          <div className="award-stage">
            <CardView card={card} intro />
          </div>
          {full && (
            <>
              {prize && <img className="set-prize" src={Object.values(prize.images!)[0]} alt="" />}
              <p>
                קיבלתם גם סקין מיוחד{prize && `, ${prize.name}`}, וגם מסגרת חדשה לתמונה.
              </p>
            </>
          )}
          <div className="actions">
            <a className="button" href="#/me/awards" onClick={closeDialog}>
              לאוסף שלי
            </a>
            <button className="button primary" onClick={closeDialog}>
              להמשיך
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="offered">
            {offered.map((one, i) => (
              <FaceDown key={one.id} rare={rare} label={pick ? `קלף ${i + 1}` : 'לפתוח את החבילה'} onClick={() => take(one)} />
            ))}
          </div>
          <p>{pick ? 'סיימתם שלב בונוס. אחד מהקלפים האלה שלכם.' : rare ? 'קיבלתם אותו על הישג. נגעו בקלף כדי להפוך אותו.' : `הגעתם לדרגה ${award.split(':')[1]}. נגעו בקלף כדי להפוך אותו.`}</p>
          <div className="actions">
            <button className="button" onClick={closeDialog}>
              אחר כך
            </button>
          </div>
        </>
      )}
    </GiftFrame>
  )
}

/** שדרוג על גביע פרק: בוחרים סקין אחד, והוא עולה רמה מיד */
function BoostDialog({ award, onClose }: { award: string; onClose: (opened: boolean) => void }) {
  const session = useSession()
  const { uid } = session.user
  const [choices] = useState(() => {
    const tiers = tiersOf(session.profile)
    return upgradable(session.profile).map((item) => ({ item, tier: tiers[item.id]! }))
  })
  const [chosen, setChosen] = useState<(typeof choices)[number] | null>(null)
  const chapter = chapters.find((c) => c.land === award.split(':')[1])

  function take(choice: (typeof choices)[number]) {
    setChosen(choice)
    // השדרוג והכרטיס נשמרים יחד, ולכן אי אפשר להשתמש בו פעמיים
    updateDoc(doc(db, 'users', uid), new FieldPath('awards', award), true, new FieldPath('skins', 'boosts', choice.item.id), increment(1)).catch(console.error)
  }

  // בלי סקין שאפשר לשדרג הוא נשאר ומחכה באוסף
  useEffect(() => {
    if (!choices.length) onClose(true)
  }, [])
  if (!choices.length) return null
  const next = chosen && ((chosen.tier + 1) as Tier)
  return (
    <GiftFrame title={next ? `רמת ${tierName(next)}!` : 'שדרוג לסקין!'} open={!!chosen} onClose={() => onClose(!!chosen)}>
      {chosen ? (
        <>
          <div className="award-stage">
            <img className="skin-turn" src={imageAt(chosen.item, Object.values(chosen.item.images!)[0]!, next!)} alt="" />
          </div>
          <p>
            <strong>{chosen.item.name}</strong> עלה רמה, וכך הוא ייראה מעכשיו.
          </p>
          <div className="actions">
            <a className="button" href="#/me/skins" onClick={closeDialog}>
              לאוסף שלי
            </a>
            <button className="button primary" onClick={closeDialog}>
              להמשיך
            </button>
          </div>
        </>
      ) : (
        <>
          <p>על הגביע של {chapter ? chapter.title : 'הפרק'}: בחרו סקין אחד שיעלה רמה.</p>
          <div className="boosts">
            {choices.map((choice) => (
              <button key={choice.item.id} type="button" onClick={() => take(choice)}>
                <img src={imageAt(choice.item, Object.values(choice.item.images!)[0]!, (choice.tier + 1) as Tier)} alt="" />
                <strong>{choice.item.name}</strong>
                <small>
                  מ{tierName(choice.tier)} ל{tierName((choice.tier + 1) as Tier)}
                </small>
              </button>
            ))}
          </div>
          <div className="actions">
            <button className="button" onClick={closeDialog}>
              אחר כך
            </button>
          </div>
        </>
      )}
    </GiftFrame>
  )
}

/** קודם מתנה סגורה. לחיצה עליה פותחת, והפרס יוצא בסיבוב. מי שסוגר לפני כן ימצא אותה באוסף */
function AwardDialog({ award, onClose }: { award: string; onClose: (opened: boolean) => void }) {
  const { uid } = useSession().user
  const [open, setOpen] = useState(false)
  const [opening, setOpening] = useState(false)
  const contents = contentsOf(award)

  useEffect(() => {
    if (!contents) onClose(true)
  }, [])

  useEffect(() => {
    if (!opening) return
    const timer = window.setTimeout(() => setOpen(true), UNWRAP_MS)
    return () => clearTimeout(timer)
  }, [opening])

  if (!contents) return null

  function unwrap() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setOpen(true)
    else {
      setOpening(true)
      navigator.vibrate?.(35)
    }
    // בלי רשת הכתיבה נשמרת במכשיר ונשלחת אחר כך. אם נדחתה, המתנה פשוט נשארת באוסף
    updateDoc(doc(db, 'users', uid), new FieldPath('awards', award), true).catch(console.error)
  }

  const title = open ? contents.title : 'יש לכם מתנה!'
  return (
    <GiftFrame title={title} open={open} onClose={() => onClose(open || opening)}>
        {open ? (
          <>
            <div className="award-stage">{contents.art}</div>
            <p>
              <strong>{contents.name}</strong>
              <br />
              {contents.why}
            </p>
            <div className="actions">
              <a className="button" href={contents.page} onClick={closeDialog}>
                לאוסף שלי
              </a>
              <button className="button primary" onClick={closeDialog}>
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
              <button className="button" onClick={closeDialog} disabled={opening}>
                אחר כך
              </button>
            </div>
          </>
        )}
    </GiftFrame>
  )
}
