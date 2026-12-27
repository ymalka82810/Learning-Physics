import type { ReactNode } from 'react'
import { RankTag } from '../game/RankTag'
import { items, specialItems } from '../../content/items'
import { useSession } from '../account/session'
import { WallPage } from '../chat/WallPage'
import { chapters } from '../../content/story'
import { chosenFrame, ownedTrophy, collectionCards, ownsCard, streakOf, waitingAwards, ownsSpecial, worldKey, isTicket } from '../game/awards'
import { medalCount } from '../game/feats'
import type { MyCard } from '../game/card'
import { gameState, pts } from '../game/rules'
import { InfoText } from '../info/InfoPage'
import { INFO, isInfo } from '../info/pages'
import { weakSubtopics } from '../practice/weak'
import { dayOf, isStudied, storyShown } from '../study/plan'
import { useFrictionOpen, useStudyPlan } from '../study/useStudyPlan'
import { MAX_STARS, missions, starsOf } from '../story/story'
import { AchievementsPage } from './AchievementsPage'
import { FramePage } from './FramePage'
import { Avatar, GEAR, PERSON, rankFrame } from './Avatar'
import { AwardsPage } from './AwardsPage'
import { ImprovementPage } from './ImprovementPage'
import { ProgressPage } from './ProgressPage'
import { Icon, MenuRow } from './Rows'
import { NewClassPage } from './NewClassPage'
import { AccountPage, MyClassPage, NotationPage, SettingsPage } from './SettingsPage'
import { sourceOf, SkinsPage } from './SkinsPage'
import { StatsPage } from './StatsPage'
import { PushPage } from '../push/PushPage'
import { BackButton, PageHead } from '../shared/PageHead'
import { Tile, Tiles } from '../shared/Tiles'

/** העמודים שנפתחים מתוך שני המסכים, ולאן חוזרים מכל אחד */
const SUB = {
  improvement: ['השיפור שלי', 'me'],
  progress: ['התפוחים שלי', 'me'],
  skins: ['הסקינים שלי', 'me'],
  stats: ['סטטיסטיקות', 'me'],
  awards: ['הגביעים שלי', 'me'],
  cards: ['קלפי המדענים', 'me'],
  achievements: ['ההישגים שלי', 'me'],
  frame: ['המסגרת לתמונה', 'me'],
  notifications: ['התראות', 'me/settings'],
  wall: ['רקע לצ׳אט', 'me/settings'],
  notation: ['סימונים בנוסחאות', 'me/settings'],
  class: ['הכיתה שלי', 'me/settings'],
  account: ['החשבון', 'me/settings'],
  'new-class': ['פתיחת כיתה', 'me/settings'],
  about: [INFO.about, 'me/settings'],
  privacy: [INFO.privacy, 'me/settings'],
  terms: [INFO.terms, 'me/settings'],
} as const

/**
 * האזור האישי: שני מסכים, ״אני״ ו״הגדרות״, ולחיצה על התמונה עוברת ביניהם.
 * מי שעוד לא הצטרף לכיתה, וגם מורה, רואים רק את ההגדרות.
 */
export function MePage(props: {
  page?: string
  card: MyCard
  needsClass?: boolean
  /** פניות על האתר שמחכות */
  siteWaiting: number
}) {
  const { card, needsClass, siteWaiting } = props
  const { role } = useSession()
  const page = props.page && props.page in SUB ? (props.page as keyof typeof SUB) : null
  const settings = props.page === 'settings' || needsClass || role !== null

  if (!page)
    return (
      <>
        <Header settings={settings ?? false} needsClass={needsClass} />
        {settings ? <SettingsPage needsClass={needsClass} siteWaiting={siteWaiting} /> : <Home siteWaiting={siteWaiting} />}
      </>
    )

  let content: ReactNode
  if (page === 'improvement') content = <ImprovementPage />
  else if (page === 'progress') content = <ProgressPage />
  else if (page === 'stats') content = <StatsPage card={card} />
  else if (page === 'skins') content = <SkinsPage />
  else if (page === 'awards') content = <AwardsPage part="cups" />
  else if (page === 'cards') content = <AwardsPage part="cards" />
  else if (page === 'achievements') content = <AchievementsPage />
  else if (page === 'frame') content = <FramePage />
  else if (page === 'wall') content = <WallPage />
  else if (page === 'notation') content = <NotationPage />
  else if (page === 'notifications') content = <PushPage />
  else if (page === 'class') content = <MyClassPage />
  else if (page === 'new-class') content = <NewClassPage />
  else if (isInfo(page)) content = <InfoText page={page} />
  else content = <AccountPage />

  const [title, back] = SUB[page]
  return (
    <>
      <PageHead to={back} title={title} came />
      {content}
    </>
  )
}

function Header({ settings, needsClass }: { settings: boolean; needsClass?: boolean }) {
  const { profile, role } = useSession()
  const friction = useFrictionOpen()
  const game = gameState(profile.progress)
  const streak = streakOf(profile.daily, dayOf())
  // למורה אין דרגה, ולכן גם לא מסגרת
  const chosen = role ? undefined : chosenFrame(profile)
  const frame = role ? undefined : rankFrame(chosen, game.level)
  const picture = <Avatar photo={profile.photo} name={profile.name} icon={settings && !role ? PERSON : GEAR} size="big" frame={frame} art={chosen} />
  return (
    <header className="me">
      {needsClass ? (
        <>
          <BackButton to="" />
          {picture}
        </>
      ) : role ? (
        picture
      ) : (
        <a className="avatar-switch" href={settings ? '#/me' : '#/me/settings'} aria-label={settings ? 'לאזור שלי' : 'להגדרות'}>
          {picture}
        </a>
      )}
      <div className="me-info">
        <h1>{profile.name}</h1>
        {settings ? (
          <small>הגדרות</small>
        ) : (
          <>
            <div className="me-rank">
              <RankTag level={game.level} friction={friction} />
              <small className="me-points">{pts(game.points)}</small>
            </div>
            <span className="meter">
              <i style={{ width: `${(game.intoLevel / game.levelSize) * 100}%` }} />
            </span>
            {streak > 1 && <small>{streak} ימים ברצף בחזרה היומית</small>}
          </>
        )}
      </div>
    </header>
  )
}

/** המסך הראשון: מה חדש, מה כדאי לעשות, ומה כבר השגתם */
function Home({ siteWaiting }: { siteWaiting: number }) {
  const profile = useSession().profile
  const { progress, awards } = profile
  const game = gameState(progress)
  const gifts = waitingAwards(progress, awards, profile.skins)
  const giftSkins = gifts.filter((key) => /^(skin|paint|boost):/.test(key)).length
  const giftMedals = gifts.filter((key) => key.startsWith('ach:')).length
  const giftCards = gifts.filter((key) => key.startsWith('card:') || isTicket(key)).length
  const medals = medalCount(awards)
  const plan = useStudyPlan()
  const day = dayOf()
  // עד שיודעים מה המורה פתח לא מציגים את מה שתלוי בזה
  const weak = plan === undefined ? undefined : weakSubtopics(progress, (id) => isStudied(plan, id, day))[0]
  const story = plan !== undefined && storyShown(plan)
  const cups = story ? [...chapters.map((_, i) => !!ownedTrophy(progress, awards, i)), !!awards && worldKey in awards] : []
  const apples = missions.reduce((sum, m) => sum + starsOf(progress, m), 0)
  const skins = items.filter(sourceOf)
  const ownedSkins = skins.filter((i) => game.items.includes(i)).length + specialItems.filter((i) => ownsSpecial(profile, i.special!)).length
  const cards = collectionCards(progress, awards)
  return (
    <>
      <ul className="list">
        {siteWaiting > 0 && <MenuRow href="#/messages/site" icon="messages" name="מצוות האתר" badge={siteWaiting} />}
        {weak && <MenuRow href={`#/practice/${weak.id}/learn`} icon="weak" name="כדאי לחזק" value={weak.title} />}
      </ul>
      <h2 className="my-head">הלמידה שלי</h2>
      <Tiles compact={2}>
        <Tile href="#/me/improvement" name="השיפור שלי" picture={<Icon name="trend" />}>
          השבוע מול שבוע שעבר
        </Tile>
        <Tile href="#/me/stats" name="סטטיסטיקות" picture={<Icon name="stats" />}>
          {game.rate === null ? 'עוד אין' : `${game.rate}% הצלחה`}
        </Tile>
      </Tiles>
      <h2 className="my-head">האוסף שלי</h2>
      <Tiles compact={3}>
        {story && (
          <Tile href="#/me/progress" name="תפוחים" picture={<span className="tile-apple"><Icon name="apple" /></span>}>
            {apples} מתוך {missions.length * MAX_STARS}
          </Tile>
        )}
        <Tile href="#/me/skins" name="סקינים" picture={<img src="skins/race-car.webp" alt="" />} badge={giftSkins}>
          {ownedSkins} מתוך {skins.length + specialItems.length}
        </Tile>
        {/* בלי סיפור ובלי כיתה אין אף גביע להשיג */}
        {(story || profile.classId) && (
          <Tile href="#/me/awards" name="גביעים" picture={<img src="awards/still/trophy-road-gold.webp" alt="" />} badge={gifts.length - giftSkins - giftMedals - giftCards}>
            {story ? `${cups.filter(Boolean).length} מתוך ${cups.length}` : 'גביע הכיתה'}
          </Tile>
        )}
        <Tile href="#/me/cards" name="קלפים" picture={<img src="awards/card-newton.webp" alt="" />} badge={giftCards}>
          {cards.filter((c) => ownsCard(progress, awards, c)).length} מתוך {cards.length}
        </Tile>
        <Tile href="#/me/achievements" name="מדליות" picture={<img src="awards/medal-aim-gold.webp" alt="" />} badge={giftMedals}>
          {medals === 0 ? 'עוד אין' : medals === 1 ? 'מדליה אחת' : `${medals} מדליות`}
        </Tile>
        <Tile href="#/me/frame" name="מסגרת" picture={<img src="awards/frame-gold.webp" alt="" />}>
          לבחירה
        </Tile>
      </Tiles>
    </>
  )
}
