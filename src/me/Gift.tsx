import { doc, FieldPath, increment, updateDoc } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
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
import { formatPoints, ITEM_POINTS, tiersOf, WINS_FOR_ITEM } from '../game/rules'
import { db } from '../shared/firebase'
import { CardView, FaceDown, MedalArt, TrophyArt, WorldTrophyArt } from './Award'
import './awards.css'
import { openGift } from './giftStore'
import { GiftBox, GiftShow } from './GiftShow'

/**
 * מתנות שמחכות באוסף: box מחזיר את הקופסה שבמקום הפרס. את חלון הפתיחה מציג NewAward, מכל מקום באתר
 */
export function useGifts() {
  const { awards: saved, progress } = useSession().profile
  return {
    waiting: (award: string) => saved?.[award] === false,
    /** הכרטיסים שמחכים לבחירת קלף */
    tickets: waitingAwards(progress, saved).filter(isTicket),
    open: openGift,
    box: (award: string) => (
      <button type="button" className="gift" onClick={() => openGift(award)}>
        <GiftBox />
        <strong>מתנה מחכה לכם</strong>
      </button>
    ),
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
      art: <TrophyArt chapter={chapter} trophy={gold ? 'gold' : 'done'} turn />,
      name: chapters[chapter]!.title,
      why: gold ? 'על שלושה תפוחים בכל שלבי הפרק' : 'על תפוח בכל שלבי הפרק',
      page: '#/me/awards',
    }
  }
  if (kind === 'world')
    return {
      title: 'גביע העולם!',
      art: <WorldTrophyArt owned turn />,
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
      art: <CardView card={card} />,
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
      art: <MedalArt id={id!} medal={secret ? undefined : medal} />,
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

interface Opening {
  award: string
  /** כמה מתנות נוספות מחכות */
  more?: number
  onClose: (opened: boolean) => void
}

/** הפתיחה המתאימה לפרס */
export const GiftDialog = (props: Opening) => (isBoost(props.award) ? <BoostDialog {...props} /> : isTicket(props.award) ? <TicketDialog {...props} /> : <AwardDialog {...props} />)

const closeDialog = (e: { currentTarget: Element }) => e.currentTarget.closest('dialog')?.close()

const Done = ({ href }: { href: string }) => (
  <div className="actions">
    <button className="button primary" onClick={closeDialog}>
      להמשיך
    </button>
    <a className="button" href={href} onClick={closeDialog}>
      לאוסף שלי
    </a>
  </div>
)

/** כמה קלפים הפוכים מציעים אחרי שלב בונוס */
const OFFERED = 3

/** כרטיס: אחרי שלב בונוס בוחרים אחד משלושה קלפים הפוכים, ועל דרגה נפתחת חבילה עם קלף אחד */
function TicketDialog({ award, more, onClose }: Opening) {
  const session = useSession()
  const { uid } = session.user
  const { progress, awards } = session.profile
  const pick = award.startsWith('pick:')
  const rare = isRare(award)
  const [offered] = useState(() => drawCards(cardsLeft(progress, awards, rare), pick ? OFFERED : 1))
  const [card, setCard] = useState<ScientistCard | null>(null)
  const [full, setFull] = useState(false)
  const chosen = useRef(false)

  function take(one: ScientistCard) {
    chosen.current = true
    setFull(completesSet(progress, awards, one))
    setCard(one)
    // הקלף והכרטיס נשמרים יחד, ולכן אי אפשר לקבל קלף פעמיים על אותו כרטיס
    updateDoc(doc(db, 'users', uid), new FieldPath('awards', award), true, new FieldPath('awards', cardKey(one)), true).catch(console.error)
  }

  const prize = card && specialItems.find((i) => i.special === setFrame(scientists.find((s) => s.cards.includes(card))!.id))
  useEffect(() => {
    if (!offered.length) onClose(true)
  }, [])
  if (!offered.length) return null
  const title = card ? (full ? `הסט של ${card.name} שלם!` : rare ? 'קלף נדיר!' : 'קלף חדש!') : pick ? 'בחרו קלף' : rare ? 'קלף נדיר!' : 'חבילה על הדרגה!'
  return (
    <GiftShow
      title={title}
      closedTitle={pick ? 'סיימתם שלב בונוס!' : rare ? 'קלף נדיר מחכה!' : 'חבילה על הדרגה!'}
      cheer={card?.id}
      more={more}
      onClose={() => onClose(chosen.current)}
      footer={
        card ? (
          <>
            <p>
              <strong>{card.name}</strong>
              <br />
              {card.fact}
            </p>
            {full && (
              <>
                {prize && <img className="set-prize" src={Object.values(prize.images!)[0]} alt="" />}
                <p>קיבלתם גם סקין מיוחד{prize && `, ${prize.name}`}, וגם מסגרת חדשה לתמונה.</p>
              </>
            )}
            <Done href="#/me/awards" />
          </>
        ) : (
          <p>{pick ? 'אחד מהקלפים האלה שלכם. בחרו.' : rare ? 'קיבלתם אותו על הישג. נגעו בקלף כדי להפוך אותו.' : `הגעתם לדרגה ${award.split(':')[1]}. נגעו בקלף כדי להפוך אותו.`}</p>
        )
      }
    >
      {card ? (
        <CardView key={card.id} card={card} />
      ) : (
        <div className="offered">
          {offered.map((one, i) => (
            <FaceDown key={one.id} rare={rare} label={pick ? `קלף ${i + 1}` : 'לפתוח את החבילה'} onClick={() => take(one)} />
          ))}
        </div>
      )}
    </GiftShow>
  )
}

/** שדרוג על גביע פרק: בוחרים סקין אחד, והוא עולה רמה מיד */
function BoostDialog({ award, more, onClose }: Opening) {
  const session = useSession()
  const { uid } = session.user
  const [choices] = useState(() => {
    const tiers = tiersOf(session.profile)
    return upgradable(session.profile).map((item) => ({ item, tier: tiers[item.id]! }))
  })
  const [chosen, setChosen] = useState<(typeof choices)[number] | null>(null)
  const taken = useRef(false)
  const chapter = chapters.find((c) => c.land === award.split(':')[1])

  function take(choice: (typeof choices)[number]) {
    taken.current = true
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
    <GiftShow
      title={next ? `רמת ${tierName(next)}!` : 'שדרוג לסקין!'}
      closedTitle="שדרוג לסקין!"
      cheer={chosen?.item.id}
      more={more}
      onClose={() => onClose(taken.current)}
      footer={
        chosen ? (
          <>
            <p>
              <strong>{chosen.item.name}</strong> עלה רמה, וכך הוא ייראה מעכשיו.
            </p>
            <Done href="#/me/skins" />
          </>
        ) : (
          <p>על הגביע של {chapter ? chapter.title : 'הפרק'}: בחרו סקין אחד שיעלה רמה.</p>
        )
      }
    >
      {chosen ? (
        <img key={chosen.item.id} className="skin-turn" src={imageAt(chosen.item, Object.values(chosen.item.images!)[0]!, next!)} alt="" />
      ) : (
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
      )}
    </GiftShow>
  )
}

/** קודם מתנה סגורה. לחיצה עליה פותחת, והפרס יוצא בסיבוב. מי שסוגר לפני כן ימצא אותה באוסף */
function AwardDialog({ award, more, onClose }: Opening) {
  const { uid } = useSession().user
  const contents = contentsOf(award)

  useEffect(() => {
    if (!contents) onClose(true)
  }, [])

  if (!contents) return null

  // בלי רשת הכתיבה נשמרת במכשיר ונשלחת אחר כך. אם נדחתה, המתנה פשוט נשארת באוסף
  const unwrap = () => void updateDoc(doc(db, 'users', uid), new FieldPath('awards', award), true).catch(console.error)

  return (
    <GiftShow
      title={contents.title}
      closedTitle="יש לכם מתנה!"
      more={more}
      onUnwrap={unwrap}
      onClose={onClose}
      footer={
        <>
          <p>
            <strong>{contents.name}</strong>
            <br />
            {contents.why}
          </p>
          <Done href={contents.page} />
        </>
      }
    >
      {contents.art}
    </GiftShow>
  )
}
