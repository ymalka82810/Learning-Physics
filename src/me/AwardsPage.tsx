import { RankTag } from '../game/RankTag'
import { useEffect, useState, type ReactNode } from 'react'
import { chapters } from '../../content/story'
import { skills } from '../../content/understanding/skills'
import { useSession } from '../account/session'
import { WORLD_KEY, WORLDS } from '../../content/worlds'
import { guests, scientists, type ScientistCard } from '../../content/scientists'
import { cardKey, hasCard, hasMet, nextTitle, RANKS_PER_CARD, ownedTrophy, collectionCards, isGuest, ownsCard, trophyKey, worldKey } from '../game/awards'
import { gameState } from '../game/rules'
import type { SubtopicProgress } from '../shared/types'
import { storyShown } from '../study/plan'
import { useFrictionOpen, useStudyPlan } from '../study/useStudyPlan'
import { goalKey } from '../../content/grove'
import { CardView, HiddenCard, TrophyArt, WorldTrophyArt, ClassCupArt } from './Award'
import './awards.css'
import { useGifts } from './Gift'
import { Showcase } from './Showcase'
import { loadSpin } from './spin'

type Shown = Omit<Parameters<typeof Showcase>[0], 'onClose'>

/** על מה הקלף התקבל. מה שנבחר אחרי שלב בונוס או על דרגה לא נשמר, ולכן נאמרים שניהם */
function whyCard(progress: Record<string, SubtopicProgress>, card: ScientistCard) {
  if (card.kind === 'first') return `קיבלתם אותו כשהגעתם לנושא של ${card.name}.`
  if (card.kind === 'rare') return 'קלף נדיר. קיבלתם אותו על הישג.'
  const skill = skills.find((s) => s.id === card.skillId)
  return skill && (isGuest(card) || hasCard(progress, card)) ? `קיבלתם אותו על תשובה נכונה בכל השאלות בנושא ״${skill.title}״.` : 'קיבלתם אותו על שלב בונוס או על דרגה.'
}

function howCard(card: ScientistCard) {
  if (card.kind === 'first') return `מקבלים אותו כשמגיעים לנושא של ${card.name}.`
  if (card.kind === 'rare') return 'קלף נדיר מקבלים רק על הישגים.'
  const skill = skills.find((s) => s.id === card.skillId)
  return `מקבלים אותו על שלב בונוס או על דרגה${skill ? `, או על תשובה נכונה בכל השאלות בנושא ״${skill.title}״` : ''}.`
}

/** שני עמודים: הגביעים (עם הדרגה), וקלפי המדענים */
export function AwardsPage({ part }: { part: 'cups' | 'cards' }) {
  const { profile: { progress, awards, classId }, role } = useSession()
  const gifts = useGifts()
  const { level } = gameState(progress)
  const next = nextTitle(level)
  const plan = useStudyPlan()
  const friction = useFrictionOpen()
  const story = plan !== undefined && storyShown(plan)
  const met = scientists.filter((s) => hasMet(progress, s) || s.cards.some((card) => ownsCard(progress, awards, card)))
  const ahead = scientists.length - met.length
  const cards = collectionCards(progress, awards)
  const owned = guests.filter((card) => cards.includes(card))
  const world = !!awards && worldKey in awards
  const [shown, setShown] = useState<Shown | null>(null)
  const classCup = !!awards && goalKey(6) in awards

  // הסיבובים של הגביעים שכבר שלכם יורדים מראש, כדי שיתחילו מיד כשפותחים
  const spins = chapters.flatMap(({ land }, i) => {
    const trophy = ownedTrophy(progress, awards, i)
    return trophy ? [`trophy-${land}${trophy === 'gold' ? '-gold' : ''}`] : []
  })
  if (classCup) spins.push('class-cup')
  if (world) spins.push(`world-${WORLD_KEY}`)
  useEffect(() => spins.forEach((name) => void loadSpin(name).catch(console.error)), [spins.join()])
  const show = (label: string, next: Shown, children: ReactNode) => (
    <button type="button" className="award-open" aria-label={label} onClick={() => setShown(next)}>
      {children}
    </button>
  )
  const slot = (card: ScientistCard) => {
    const own = ownsCard(progress, awards, card)
    const rare = card.kind === 'rare'
    return (
      <li key={card.id}>
        {gifts.waiting(cardKey(card))
          ? gifts.box(cardKey(card))
          : own
            ? show(`הקלף של ${card.name}: ${card.fact}`, { title: card.name, art: <CardView card={card} big />, why: <p>{whyCard(progress, card)}</p>, more: card.more }, <CardView card={card} />)
            : show(`קלף של ${card.name} שעוד לא קיבלתם`, { title: rare ? 'קלף נדיר' : 'עוד לא שלכם', art: <HiddenCard rare={rare} />, why: <p>{howCard(card)}</p> }, <HiddenCard rare={rare} />)}
      </li>
    )
  }
  const count = (cards: readonly ScientistCard[]) => cards.filter((card) => ownsCard(progress, awards, card)).length
  return (
    <>
      {part === 'cups' && (
        <>
          <div className="rank-tag-line">
            הדרגה שלכם:
            <RankTag level={level} friction={friction} />
            {next && `אחרי רמה 5 תקבלו את השם ״${next[1]}״, תגית בצורה חדשה ומסגרת חדשה.`}
          </div>
          <h2>{WORLDS[0]}</h2>
          {story && (
            <>
              <h3>גביע העולם</h3>
              <div className="world-trophy">
                {gifts.waiting(worldKey)
                  ? gifts.box(worldKey)
                  : show(
                      'גביע העולם',
                      { title: 'גביע העולם', art: <WorldTrophyArt owned={world} turn={world} big />, why: <p>{world ? `יש לכם גביע בכל הפרקים של ״${WORLDS[0]}״.` : 'מקבלים אותו כשיש גביע בכל הפרקים של העולם.'}</p> },
                      <WorldTrophyArt owned={world} />,
                    )}
                {!world && <small>מחכה למי שיש לו גביע בכל הפרקים</small>}
              </div>
              <h3>גביעי פרקים</h3>
              <p className="muted">תפוח בכל שלבי הפרק נותן גביע, ושלושה תפוחים בכולם הופכים אותו לזהב.</p>
              <ul className="awards me-cups">
                {chapters.map((chapter, i) => {
                  const trophy = ownedTrophy(progress, awards, i)
                  // מתנת הזהב קודמת, כי היא הגביע שמוצג אחר כך
                  const gift = [trophyKey(i, 'gold'), trophyKey(i, 'done')].find(gifts.waiting)
                  const name = trophy === 'gold' ? 'גביע זהב' : trophy === 'done' ? 'גביע' : 'עוד לא שלכם'
                  const why = trophy === 'gold' ? 'על שלושה תפוחים בכל שלבי הפרק.' : trophy === 'done' ? 'על תפוח בכל שלבי הפרק. שלושה תפוחים בכולם יהפכו אותו לזהב.' : 'מקבלים אותו על תפוח בכל שלבי הפרק.'
                  return (
                    <li key={chapter.title} data-trophy={trophy ?? 'none'}>
                      {gift ? (
                        <>
                          {gifts.box(gift)}
                          <strong>{chapter.title}</strong>
                        </>
                      ) : (
                        show(
                          `${chapter.title}: ${name}`,
                          {
                            title: trophy ? name : 'הגביע שמחכה',
                            art: <TrophyArt chapter={i} trophy={trophy} turn={!!trophy} big />,
                            why: (
                              <>
                                <p>
                                  <strong>{chapter.title}</strong>
                                </p>
                                <p>{why}</p>
                              </>
                            ),
                          },
                          <>
                            <TrophyArt chapter={i} trophy={trophy} />
                            <strong>{chapter.title}</strong>
                            <small>{name}</small>
                          </>,
                        )
                      )}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
          {classId && !role && (
            <>
              <h3>גביע הכיתה</h3>
              <div className="world-trophy">
                {gifts.waiting(goalKey(6))
                  ? gifts.box(goalKey(6))
                  : show(
                      'גביע הכיתה',
                      { title: 'גביע הכיתה', art: <ClassCupArt owned={classCup} turn={classCup} big />, why: <p>{classCup ? 'על היעד השישי של המטע הכיתתי, שהגעתם אליו יחד.' : 'מקבלים אותו כשהמטע הכיתתי גדל מספיק.'}</p> },
                      <ClassCupArt owned={classCup} />,
                    )}
                {!classCup && <small>מחכה בהמשך <a href="#/class/grove">המטע הכיתתי</a></small>}
              </div>
            </>
          )}
        </>
      )}
      {part === 'cards' && (
        <>
          <h2>
            {WORLDS[0]} <small>{count(cards)} מתוך {cards.length}</small>
          </h2>
          <p className="muted">
            מדען מצטרף כשמגיעים לנושא שלו. עוד קלפים מקבלים על שלבי בונוס, על כל {RANKS_PER_CARD === 2 ? 'דרגה שנייה' : `${RANKS_PER_CARD} דרגות`}, ועל{' '}
            <a href="#/practice/types">שאלות ההבנה</a>.
          </p>
          {gifts.tickets.length > 0 && (
            <button type="button" className="button primary" onClick={() => gifts.open(gifts.tickets[0]!)}>
              {gifts.tickets.length === 1 ? 'קלף אחד מחכה שתבחרו אותו' : `${gifts.tickets.length} קלפים מחכים שתבחרו אותם`}
            </button>
          )}
          {met.map(({ id, name, cards }) => (
            <section key={id} className="card-set" data-full={count(cards) === cards.length}>
              <h4>
                {name} <small>{count(cards) === cards.length ? 'סט שלם' : `${count(cards)} מתוך ${cards.length}`}</small>
              </h4>
              <ul className="card-strip" tabIndex={0} aria-label={`הקלפים של ${name}`}>{cards.map(slot)}</ul>
            </section>
          ))}
          {ahead > 0 && (
            <section className="card-set">
              <p className="muted">{ahead === 1 ? 'עוד מדען אחד מחכה' : `עוד ${ahead} מדענים מחכים`} לכם בהמשך הדרך.</p>
              {/* צללית לכל מדען שעוד לא פגשתם, כמו בסקינים */}
              <ul className="cards-ahead">
                {scientists
                  .filter((s) => !met.includes(s))
                  .map(({ id, name, cards }) => (
                    <li key={id}>
                      {show(`${name}, עוד לא פגשתם`, { title: 'עוד לא שלכם', art: <HiddenCard />, why: <p>{howCard(cards.find((c) => c.kind === 'first') ?? cards[0]!)}</p> }, <HiddenCard />)}
                      <small>{name}</small>
                    </li>
                  ))}
              </ul>
            </section>
          )}
          {owned.length > 0 && (
            <section className="card-set">
              <h4>מהעולמות הבאים</h4>
              <ul className="card-strip" tabIndex={0} aria-label="קלפים מהעולמות הבאים">{owned.map(slot)}</ul>
            </section>
          )}
        </>
      )}
      {shown && <Showcase {...shown} onClose={() => setShown(null)} />}
    </>
  )
}
