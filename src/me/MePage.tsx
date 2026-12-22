import type { ReactNode } from 'react'
import { useSession } from '../account/session'
import type { MyCard } from '../game/card'
import { InquiryPage } from '../messages/InquiryPage'
import { AdminMessagesPage } from '../messages/AdminMessagesPage'
import { MessagesPage } from '../messages/MessagesPage'
import { Tabs } from '../shared/Tabs'
import type { Inquiry, News } from '../shared/types'
import { ProgressPage } from './ProgressPage'
import { SettingsPage } from './SettingsPage'
import { SkinsPage } from './SkinsPage'
import { StatsPage } from './StatsPage'

const PAGES = [
  ['progress', 'התקדמות'],
  ['stats', 'סטטיסטיקות'],
  ['skins', 'סקינים'],
  ['messages', 'הודעות'],
  ['settings', 'הגדרות'],
] as const

/** האזור האישי: כל מה ששייך למשתמש עצמו, בעמודים שעוברים ביניהם למעלה. */
export function MePage(props: {
  page?: string
  item?: string
  card: MyCard
  /** השיחות של התלמיד, ואצל מנהל כל הפניות אליו */
  inquiries: Inquiry[] | null
  news: News[]
  /** כמה הודעות חדשות מחכות */
  unread: number
}) {
  const { item, card, inquiries, news, unread } = props
  const { profile, role } = useSession()
  const page = PAGES.find(([id]) => id === props.page)?.[0] ?? 'progress'

  let content: ReactNode
  if (page === 'progress') content = <ProgressPage />
  else if (page === 'stats') content = <StatsPage card={card} />
  else if (page === 'skins') content = <SkinsPage />
  else if (page === 'settings') content = <SettingsPage />
  else if (item) content = <InquiryPage key={item} inquiry={inquiries?.find((i) => i.id === item)} loading={!inquiries} admin={role !== null} />
  else if (role) content = <AdminMessagesPage inbox={inquiries} news={news} />
  else content = <MessagesPage inquiries={inquiries} news={news} />

  return (
    <>
      <header className="me">
        {profile.photo && <img className="photo" src={profile.photo} alt="" referrerPolicy="no-referrer" />}
        <h1>{profile.name}</h1>
        {role && (
          <a className="button small" href="#/admin">
            ניהול
          </a>
        )}
      </header>
      <Tabs
        label="העמודים שלי"
        tabs={PAGES.map(([id, name]) => ({
          path: `me/${id}`,
          name,
          current: id === page,
          badge: id === 'messages' ? unread : 0,
        }))}
      />
      {content}
    </>
  )
}
