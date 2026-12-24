import type { ReactNode } from 'react'
import { useSession } from '../account/session'
import { useMyCard } from '../game/card'
import { Avatar, GEAR } from '../me/Avatar'
import { NewClassPage } from '../me/NewClassPage'
import { ICONS } from '../me/Rows'
import { useInbox } from '../messages/inquiries'
import { SiteChat } from '../messages/SiteChat'
import { SiteList } from '../messages/SiteList'
import { people } from '../messages/timeline'
import { PushOffer, usePushRefresh } from '../push/PushPage'
import { NavBar, type NavTab } from '../shared/NavBar'
import { PageHead } from '../shared/PageHead'
import { chooseView } from '../shared/view'
import { SiteClass } from './SiteClass'
import { SiteHome } from './SiteHome'
import { SiteSettings } from './SiteSettings'

/**
 * האתר של מנהל האתר: סטטיסטיקות, הכיתות והפניות. נפרד לגמרי מהמסכים של מורה ושל תלמיד,
 * שאותם הוא רואה כשהוא בוחר בהם בהגדרות. route: הכתובת, אחרי שקישורים ישנים תורגמו.
 */
export function SiteApp({ route }: { route: string[] }) {
  const session = useSession()
  const inbox = useInbox()
  // גם מוחק כרטיסי דירוג ישנים של מורים, ורק מנהל האתר יכול
  useMyCard(session)
  usePushRefresh()
  const { profile } = session
  const unread = people(inbox ?? [], {}, profile.chatSeen).filter((p) => p.unread).length
  // קישורים מלפני שלפניות היה אזור משלהן
  const [area = '', first] = route[0] === 'messages' ? ['inbox', route[1] === 'site' ? route[2] : undefined] : route

  let page: ReactNode
  if (area === 'inbox' && first) {
    // קישור ישן מכיל מזהה של פנייה, ולא של אדם
    const person = inbox?.find((i) => i.id === first)?.uid ?? first
    page = <SiteChat key={person} uid={person} inquiries={inbox?.filter((i) => i.uid === person) ?? null} admin />
  } else if (area === 'inbox')
    page = (
      <>
        <h1>פניות על האתר</h1>
        <SiteList inbox={inbox} />
      </>
    )
  else if (area === 'classes' && first === 'new')
    page = (
      <>
        <PageHead to="" place="ניהול האתר" title="פתיחת כיתה" />
        <NewClassPage settings={(id) => `classes/${id}`} />
      </>
    )
  else if (area === 'classes' && first) page = <SiteClass key={first} classId={first} />
  else if (area === 'me') page = <SiteSettings page={first} />
  else if (area === 'join') page = <InviteNote />
  else page = <SiteHome />

  const drawn = (path: string) => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  )
  const tabs: NavTab[] = [
    { id: '', name: 'האתר', href: '#/', picture: drawn(ICONS.stats), badge: 0 },
    { id: 'inbox', name: 'פניות', href: '#/inbox', picture: drawn(ICONS.messages), badge: unread },
    { id: 'me', name: 'הגדרות', href: '#/me/settings', picture: <Avatar photo={profile.photo} name={profile.name} icon={GEAR} size="small" />, badge: 0 },
  ]
  return (
    <div className="app">
      <main>
        {area === '' && <PushOffer />}
        {page}
      </main>
      <NavBar tabs={tabs} active={area === 'inbox' || area === 'me' ? area : ''} />
    </div>
  )
}

/** קישור הזמנה הוא לתלמידים. מנהל האתר בודק אותו במצב תלמיד, והכתובת נשארת */
function InviteNote() {
  return (
    <>
      <h1>קישור הזמנה לכיתה</h1>
      <div className="card">
        <p>הקישור הזה מיועד לתלמידים. כדי לבדוק אותו, עוברים למצב תלמיד.</p>
        <button type="button" className="button primary" onClick={() => chooseView('student')}>
          מעבר למצב תלמיד
        </button>
      </div>
    </>
  )
}
