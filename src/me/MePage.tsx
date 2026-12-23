import type { ReactNode } from 'react'
import { items } from '../../content/items'
import { topics } from '../../content/topics'
import { useSession } from '../account/session'
import type { MyCard } from '../game/card'
import { formatPoints, gameState } from '../game/rules'
import { InfoText } from '../info/InfoPage'
import { INFO, isInfo } from '../info/pages'
import { InquiryPage } from '../messages/InquiryPage'
import { AdminMessagesPage } from '../messages/AdminMessagesPage'
import { MessagesPage } from '../messages/MessagesPage'
import { mastery } from '../practice/mastery'
import { MAX_STARS, missions, starsOf } from '../story/story'
import type { Inquiry, News } from '../shared/types'
import { Avatar, GEAR, PERSON } from './Avatar'
import { ProgressPage } from './ProgressPage'
import { MenuRow } from './Rows'
import { AccountPage, MyClassPage, NotationPage, SettingsPage } from './SettingsPage'
import { sourceOf, SkinsPage } from './SkinsPage'
import { StatsPage } from './StatsPage'

/** העמודים שנפתחים מתוך שני המסכים, ולאן חוזרים מכל אחד */
const SUB = {
  messages: ['הודעות', 'me'],
  progress: ['התפוחים שלי', 'me'],
  skins: ['הסקינים שלי', 'me'],
  stats: ['סטטיסטיקות', 'me'],
  notation: ['סימונים בנוסחאות', 'me/settings'],
  class: ['הכיתה שלי', 'me/settings'],
  account: ['יציאה ומחיקה', 'me/settings'],
  about: [INFO.about, 'me/settings'],
  privacy: [INFO.privacy, 'me/settings'],
  terms: [INFO.terms, 'me/settings'],
} as const

/**
 * האזור האישי: שני מסכים, ״אני״ ו״הגדרות״, ולחיצה על התמונה עוברת ביניהם.
 * מי שעוד לא הצטרף לכיתה רואה רק את ההגדרות.
 */
export function MePage(props: {
  page?: string
  item?: string
  card: MyCard
  /** השיחות של התלמיד, ואצל מנהל כל הפניות אליו */
  inquiries: Inquiry[] | null
  news: News[]
  /** כמה הודעות חדשות מחכות */
  unread: number
  needsClass?: boolean
}) {
  const { item, card, inquiries, news, unread, needsClass } = props
  const { role } = useSession()
  const page = props.page && props.page in SUB ? (props.page as keyof typeof SUB) : null
  const settings = props.page === 'settings' || needsClass

  if (!page)
    return (
      <>
        {needsClass && (
          <p className="crumb">
            <a href="#/">חזרה</a>
          </p>
        )}
        <Header settings={settings ?? false} needsClass={needsClass} />
        {settings ? <SettingsPage card={card} needsClass={needsClass} /> : <Home inquiries={unread} />}
      </>
    )

  let content: ReactNode
  if (page === 'progress') content = <ProgressPage />
  else if (page === 'stats') content = <StatsPage card={card} />
  else if (page === 'skins') content = <SkinsPage />
  else if (page === 'notation') content = <NotationPage />
  else if (page === 'class') content = <MyClassPage />
  else if (page === 'account') content = <AccountPage />
  else if (isInfo(page)) content = <InfoText page={page} />
  else if (item) content = <InquiryPage key={item} inquiry={inquiries?.find((i) => i.id === item)} loading={!inquiries} admin={role !== null} />
  else if (role) content = <AdminMessagesPage inbox={inquiries} news={news} />
  else content = <MessagesPage inquiries={inquiries} news={news} />

  const [title, back] = SUB[page]
  return (
    <>
      {/* בתוך שיחה יש כבר קישור חזרה לכל ההודעות */}
      {!item && (
        <>
          <p className="crumb">
            <a href={`#/${back}`}>‹ חזרה</a>
          </p>
          <h1>{title}</h1>
        </>
      )}
      {content}
    </>
  )
}

function Header({ settings, needsClass }: { settings: boolean; needsClass?: boolean }) {
  const { profile, role } = useSession()
  const game = gameState(profile.progress)
  const picture = <Avatar photo={profile.photo} name={profile.name} icon={settings ? PERSON : GEAR} size="big" />
  return (
    <header className="me">
      {needsClass ? (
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
            <small>
              רמה {game.level} · {formatPoints(game.points)} נקודות
            </small>
            <span className="meter">
              <i style={{ width: `${(game.intoLevel / game.levelSize) * 100}%` }} />
            </span>
          </>
        )}
      </div>
      {role && (
        <a className="button small" href="#/admin">
          ניהול
        </a>
      )}
    </header>
  )
}

/** המסך הראשון: מה חדש, מה כדאי לעשות, ומה כבר השגתם */
function Home({ inquiries }: { inquiries: number }) {
  const { progress } = useSession().profile
  const game = gameState(progress)
  const weak = topics
    .flatMap((t) => t.subtopics)
    .find((s) => (progress[s.id]?.recent.length ?? 0) > 0 && mastery(progress[s.id]).ratio < 0.5)
  const apples = missions.reduce((sum, m) => sum + starsOf(progress, m), 0)
  const skins = items.filter(sourceOf)
  return (
    <>
      <ul className="list">
        <MenuRow href="#/me/messages" icon="messages" name="הודעות" badge={inquiries} />
        {weak && <MenuRow href={`#/practice/${weak.id}/learn`} icon="weak" name="כדאי לחזק" value={weak.title} />}
      </ul>
      <ul className="list">
        <MenuRow href="#/me/progress" icon="apple" name="התפוחים שלי" value={`${apples} מתוך ${missions.length * MAX_STARS}`} />
        <MenuRow href="#/me/skins" icon="skins" name="הסקינים שלי" value={`${skins.filter((i) => game.items.includes(i)).length} מתוך ${skins.length}`} />
        <MenuRow href="#/me/stats" icon="stats" name="סטטיסטיקות" value={game.rate === null ? 'עוד אין' : `${game.rate}% הצלחה`} />
      </ul>
    </>
  )
}
