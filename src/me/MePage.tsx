import type { ReactNode } from 'react'
import { RankTag } from '../game/RankTag'
import { items, specialItems } from '../../content/items'
import { useSession } from '../account/session'
import { chapters } from '../../content/story'
import { chosenFrame, ownedTrophy, collectionCards, ownsCard, streakOf, knowsFriction, waitingAwards, ownsSpecial, worldKey } from '../game/awards'
import type { MyCard } from '../game/card'
import { formatPoints, gameState } from '../game/rules'
import { InfoText } from '../info/InfoPage'
import { INFO, isInfo } from '../info/pages'
import { weakSubtopics } from '../practice/weak'
import { dayOf, isStudied, storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { MAX_STARS, missions, starsOf } from '../story/story'
import { AchievementsPage } from './AchievementsPage'
import { FramePage } from './FramePage'
import { Avatar, GEAR, PERSON, rankFrame } from './Avatar'
import { AwardsPage } from './AwardsPage'
import { ImprovementPage } from './ImprovementPage'
import { ProgressPage } from './ProgressPage'
import { MenuRow } from './Rows'
import { NewClassPage } from './NewClassPage'
import { AccountPage, MyClassPage, NotationPage, SettingsPage } from './SettingsPage'
import { sourceOf, SkinsPage } from './SkinsPage'
import { StatsPage } from './StatsPage'
import { PushPage } from '../push/PushPage'
import { BackButton, PageHead } from '../shared/PageHead'

/** העמודים שנפתחים מתוך שני המסכים, ולאן חוזרים מכל אחד */
const SUB = {
  improvement: ['השיפור שלי', 'me'],
  progress: ['התפוחים שלי', 'me'],
  skins: ['הסקינים שלי', 'me'],
  stats: ['סטטיסטיקות', 'me'],
  awards: ['הגביעים והקלפים', 'me'],
  achievements: ['ההישגים שלי', 'me'],
  frame: ['המסגרת לתמונה', 'me'],
  notifications: ['התראות', 'me/settings'],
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
        {settings ? <SettingsPage card={card} needsClass={needsClass} siteWaiting={siteWaiting} /> : <Home siteWaiting={siteWaiting} />}
      </>
    )

  let content: ReactNode
  if (page === 'improvement') content = <ImprovementPage />
  else if (page === 'progress') content = <ProgressPage />
  else if (page === 'stats') content = <StatsPage card={card} />
  else if (page === 'skins') content = <SkinsPage />
  else if (page === 'awards') content = <AwardsPage />
  else if (page === 'achievements') content = <AchievementsPage />
  else if (page === 'frame') content = <FramePage />
  else if (page === 'notation') content = <NotationPage />
  else if (page === 'notifications') content = <PushPage />
  else if (page === 'class') content = <MyClassPage />
  // רק מנהל ראשי פותח כיתות
  else if (page === 'new-class') content = role?.role === 'head' ? <NewClassPage /> : <AccountPage />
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
            <RankTag level={game.level} friction={knowsFriction(profile.progress)} />
            <small>
              דרגה {game.level} · {formatPoints(game.points)} נקודות
            </small>
            {streak > 1 && <small>{streak} ימים ברצף בחזרה היומית</small>}
            <span className="meter">
              <i style={{ width: `${(game.intoLevel / game.levelSize) * 100}%` }} />
            </span>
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
  const medals = Object.keys(awards ?? {}).filter((key) => key.startsWith('ach:')).length
  const plan = useStudyPlan()
  const day = dayOf()
  // עד שיודעים מה המורה פתח לא מציגים את מה שתלוי בזה
  const weak = plan === undefined ? undefined : weakSubtopics(progress, (id) => isStudied(plan, id, day))[0]
  const story = plan !== undefined && storyShown(plan)
  const cups = story ? [...chapters.map((_, i) => !!ownedTrophy(progress, awards, i)), !!awards && worldKey in awards] : []
  const apples = missions.reduce((sum, m) => sum + starsOf(progress, m), 0)
  const skins = items.filter(sourceOf)
  return (
    <>
      <ul className="list">
        {siteWaiting > 0 && <MenuRow href="#/messages/site" icon="messages" name="מצוות האתר" badge={siteWaiting} />}
        {weak && <MenuRow href={`#/practice/${weak.id}/learn`} icon="weak" name="כדאי לחזק" value={weak.title} />}
      </ul>
      <ul className="list">
        <MenuRow href="#/me/improvement" icon="stats" name="השיפור שלי" />
        {story && <MenuRow href="#/me/progress" icon="apple" name="התפוחים שלי" value={`${apples} מתוך ${missions.length * MAX_STARS}`} />}
        <MenuRow href="#/me/skins" icon="skins" name="הסקינים שלי" badge={giftSkins} value={`${skins.filter((i) => game.items.includes(i)).length + specialItems.filter((i) => ownsSpecial(profile, i.special!)).length} מתוך ${skins.length + specialItems.length}`} />
        <MenuRow
          href="#/me/awards"
          icon="stats"
          name={story ? 'הגביעים והקלפים' : 'קלפי המדענים'}
          badge={gifts.length - giftSkins - giftMedals}
          value={`${cups.filter(Boolean).length + collectionCards(progress, awards).filter((c) => ownsCard(progress, awards, c)).length} מתוך ${cups.length + collectionCards(progress, awards).length}`}
        />
        <MenuRow href="#/me/achievements" icon="medal" name="ההישגים שלי" badge={giftMedals} value={medals === 0 ? 'עוד אין' : medals === 1 ? 'מדליה אחת' : `${medals} מדליות`} />
        <MenuRow href="#/me/frame" icon="person" name="המסגרת לתמונה" />
        <MenuRow href="#/me/stats" icon="stats" name="סטטיסטיקות" value={game.rate === null ? 'עוד אין' : `${game.rate}% הצלחה`} />
      </ul>
    </>
  )
}
