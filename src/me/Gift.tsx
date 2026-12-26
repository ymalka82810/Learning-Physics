import { doc, FieldPath, increment, updateDoc } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { imageAt, items, sourcesOf, specialItems, tierName, type Item, type Tier } from '../../content/items'
import { findSubtopic } from '../../content/topics'
import { chapters } from '../../content/story'
import { skills } from '../../content/understanding/skills'
import { useSession } from '../account/session'
import { achievements, hiddenAchievements, MEDAL_ART, MEDALS, type Medal } from '../../content/achievements'
import { frameImage, setFrame, SPROUT_FRAME, TREE_FRAME } from '../../content/frames'
import { GOALS } from '../../content/grove'
import { paints, RANKS_PER_PAINT, swatch } from '../../content/paints'
import { allCards, scientists, type ScientistCard } from '../../content/scientists'
import { WORLD_KEY, WORLDS } from '../../content/worlds'
import { cardKey, cardsLeft, completesSet, drawCards, isBoost, isRare, isTicket, upgradable, waitingAwards, titleOf } from '../game/awards'
import { ITEM_POINTS, tiersOf, WINS_FOR_ITEM, pts } from '../game/rules'
import { db } from '../shared/firebase'
import { load } from './preload'
import { loadSpin } from './spin'
import { CardView, FaceDown, MedalArt, TrophyArt, WorldTrophyArt } from './Award'
import './awards.css'
import { openGift } from './giftStore'
import { GiftBox, GiftShow, UpgradeShow } from './GiftShow'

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

const worldArt = `world-${WORLD_KEY}`

/** הציור הגדול של סקין ברמה הראשונה (art/render_skins.py עם BIG=1) */
const bigSkin = (path: string) => path.replace('skins/', 'skins/big/')

/** מה יש במתנה: הכותרת, הציור, השם ועל מה היא ניתנה. null למפתח שכבר אין לו פרס */
function contentsOf(award: string) {
  const [kind, id, level] = award.split(':')
  if (kind === 'trophy') {
    const chapter = chapters.findIndex((c) => c.land === id)
    if (chapter < 0) return null
    const gold = level === 'gold'
    return {
      title: gold ? 'גביע זהב!' : 'גביע חדש!',
      images: [`awards/big/trophy-${id}${gold ? '-gold' : ''}.webp`],
      spin: gold ? undefined : `trophy-${id}`,
      art: <TrophyArt chapter={chapter} trophy={gold ? 'gold' : 'done'} turn={!gold} big />,
      upgrade: gold ? { from: <TrophyArt chapter={chapter} trophy="done" big />, to: <TrophyArt chapter={chapter} trophy="gold" big /> } : undefined,
      name: chapters[chapter]!.title,
      why: gold ? 'על שלושה תפוחים בכל שלבי הפרק' : 'על תפוח בכל שלבי הפרק',
      page: '#/me/awards',
    }
  }
  if (kind === 'world')
    return {
      title: 'גביע העולם!',
      images: [`awards/big/${worldArt}.webp`],
      spin: worldArt,
      art: <WorldTrophyArt owned turn big />,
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
      images: [`awards/card-${card.art}.webp`, `awards/big/card-${card.art}.webp`],
      art: <CardView card={card} big />,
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
      images: [`awards/big/medal-${id}${secret ? '' : `-${MEDAL_ART[medal - 1]}`}.webp`],
      art: <MedalArt id={id!} medal={secret ? undefined : medal} big />,
      upgrade: !secret && medal > 1 ? { from: <MedalArt id={id!} medal={(medal - 1) as Medal} big />, to: <MedalArt id={id!} medal={medal} big /> } : undefined,
      name: (secret ?? known)!.name,
      why: `${secret ? secret.why : known!.targets[medal - 1] === 1 && known!.one ? known!.one : `${known!.targets[medal - 1]} ${known!.what}`}.${extra}`,
      page: '#/me/achievements',
    }
  }
  if (kind === 'class') {
    const goal = GOALS.find((g) => g.n === Number(id))
    if (!goal) return null
    const frame = goal.n === 1 ? SPROUT_FRAME : goal.n === 3 ? TREE_FRAME : undefined
    const image = frame ? frameImage(frame) : goal.n === 5 ? 'skins/big/apple-cart.webp' : goal.n === 6 ? 'awards/big/class-cup.webp' : goal.n === 4 ? 'awards/card-back.webp' : undefined
    const picture = (path: string) => <img className="skin-turn" src={path} alt="" />
    return {
      title: goal.n === 3 ? 'המסגרת שלכם צמחה!' : 'הכיתה הגיעה ליעד!',
      images: image ? [image] : [],
      art: image ? picture(image) : <span className="grove-wallpaper" />,
      spin: goal.n === 6 ? 'class-cup' : undefined,
      upgrade: goal.n === 3 ? { from: picture(frameImage(SPROUT_FRAME)), to: picture(frameImage(TREE_FRAME)) } : undefined,
      name: goal.reward,
      why: 'יחד אספתם מספיק תפוחים ליעד. היכנסו למטע לראות מה צמח.',
      page: '#/class/grove',
    }
  }
  const paint = kind === 'paint' && paints.find((p) => p.id === Number(id))
  if (paint)
    return {
      title: 'צבע חדש לסקינים!',
      images: [],
      art: <span className="paint-drop" style={{ background: swatch(paint) }} />,
      name: paint.name,
      why: `הגעתם ל${titleOf(paint.id * RANKS_PER_PAINT)}. בחרו באוסף איזה סקין לצבוע`,
      page: '#/me/skins',
    }
  const item = items.find((i) => i.id === id)
  if (kind !== 'skin' || !item) return null
  const first = Object.values(item.images ?? {})[0]
  const image = first && bigSkin(first)
  return {
    title: 'סקין חדש!',
    images: image ? [image] : [],
    art: image ? <img className="skin-turn" src={image} alt="" /> : null,
    name: item.name,
    why: `על ${WINS_FOR_ITEM} תשובות נכונות ${sourcesOf(item).length > 1 ? 'בנושאים' : 'בנושא'}: ${sourceNames(item)}. ועוד ${pts(ITEM_POINTS)}`,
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

  // הציורים של הקלפים המוצעים נטענים עוד לפני הבחירה, כדי שהקלף לא יופיע ריק
  useEffect(() => offered.forEach((one) => [`awards/card-${one.art}.webp`, `awards/big/card-${one.art}.webp`].forEach(load)), [])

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
              הקלף של <strong>{card.name}</strong>, {pick ? 'על שלב הבונוס' : award === 'rare:grove' ? 'על יעד של הכיתה' : rare ? 'על הישג' : `על ${titleOf(Number(award.split(':')[1]))}`}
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
          <p>{pick ? 'אחד מהקלפים האלה שלכם. בחרו.' : rare ? `קיבלתם אותו על ${award === 'rare:grove' ? 'יעד של הכיתה' : 'הישג'}. נגעו בקלף כדי להפוך אותו.` : `הגעתם ל${titleOf(Number(award.split(':')[1]))}. נגעו בקלף כדי להפוך אותו.`}</p>
        )
      }
    >
      {card ? (
        <div key={card.id} className="picked">
          <CardView card={card} big />
        </div>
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
  const picture = (choice: (typeof choices)[number], tier: Tier) => imageAt(choice.item, Object.values(choice.item.images!)[0]!, tier)
  return (
    <UpgradeShow
      title="שדרוג לסקין!"
      doneTitle={next ? `רמת ${tierName(next)}!` : ''}
      more={more}
      onClose={() => onClose(taken.current)}
      intro={<p>על הגביע של {chapter ? chapter.title : 'הפרק'}: בחרו סקין אחד שיעלה רמה.</p>}
      from={chosen ? <img src={picture(chosen, chosen.tier)} alt="" /> : undefined}
      to={chosen ? <img src={picture(chosen, next!)} alt="" /> : undefined}
      picker={
        <div className="boosts">
          {choices.map((choice) => (
            <button key={choice.item.id} type="button" onClick={() => take(choice)}>
              <img src={picture(choice, choice.tier)} alt="" />
              <strong>{choice.item.name}</strong>
              <small>
                מ{tierName(choice.tier)} ל{tierName((choice.tier + 1) as Tier)}
              </small>
            </button>
          ))}
        </div>
      }
      footer={
        <>
          <p>
            <strong>{chosen?.item.name}</strong> עלה רמה, וכך הוא ייראה מעכשיו.
          </p>
          <Done href="#/me/skins" />
        </>
      }
    />
  )
}

/** קודם מתנה סגורה. לחיצה עליה פותחת, והפרס יוצא בסיבוב. מי שסוגר לפני כן ימצא אותה באוסף */
function AwardDialog({ award, more, onClose }: Opening) {
  const { uid } = useSession().user
  const contents = contentsOf(award)

  useEffect(() => {
    if (!contents) return onClose(true)
    contents.images.forEach(load)
    if (contents.spin) loadSpin(contents.spin).catch(console.error)
  }, [])

  if (!contents) return null

  // בלי רשת הכתיבה נשמרת במכשיר ונשלחת אחר כך. אם נדחתה, המתנה פשוט נשארת באוסף
  const unwrap = () => void updateDoc(doc(db, 'users', uid), new FieldPath('awards', award), true).catch(console.error)

  const footer = (
    <>
      <p>
        <strong>{contents.name}</strong>
        <br />
        {contents.why}
      </p>
      <Done href={contents.page} />
    </>
  )
  if (contents.upgrade)
    return <UpgradeShow title="יש לכם שדרוג!" doneTitle={contents.title} {...contents.upgrade} footer={footer} more={more} onStart={unwrap} onClose={onClose} />

  return (
    <GiftShow
      title={contents.title}
      closedTitle="יש לכם מתנה!"
      more={more}
      onUnwrap={unwrap}
      onClose={onClose}
      footer={footer}
    >
      {contents.art}
    </GiftShow>
  )
}
