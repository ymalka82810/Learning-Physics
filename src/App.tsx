import type { ReactNode } from 'react'
import { AccountPage } from './account/AccountPage'
import { JoinClassPage } from './account/JoinClassPage'
import { useSession, useSessionState } from './account/session'
import { WelcomePage } from './account/WelcomePage'
import { AdminPage } from './admin/AdminPage'
import { useMyCard } from './game/card'
import { ClassPage } from './game/ClassPage'
import { HomePage } from './home/HomePage'
import { InquiryPage } from './messages/InquiryPage'
import { useInbox, useMyInquiries } from './messages/inquiries'
import { MessagesPage } from './messages/MessagesPage'
import { PracticePage } from './practice/PracticePage'
import { QuestionPage } from './practice/QuestionPage'
import { TryPage } from './practice/TryPage'
import { useRoute } from './shared/router'
import { MissionPage } from './story/MissionPage'

export function App() {
  const state = useSessionState()
  const [area, invite] = useRoute()
  if (state.status === 'loading') return <p className="center muted">טוען…</p>
  if (state.status === 'error')
    return (
      <div className="center">
        <p>{state.message}</p>
        <button className="button" onClick={() => window.location.reload()}>
          לנסות שוב
        </button>
      </div>
    )
  // אפשר לנסות שאלה גם לפני הכניסה וגם לפני ההצטרפות לכיתה
  if (area === 'try') return <TryPage back={invite ? `join/${invite}` : ''} />
  if (state.status === 'out') return <WelcomePage />
  return <SignedIn />
}

function SignedIn() {
  const session = useSession()
  const route = useRoute()
  const mine = useMyInquiries(session.user.uid)
  const inbox = useInbox(session)
  const card = useMyCard(session)
  const [area = '', first, second] = route

  // מנהל לא חייב להשתייך לכיתה. תלמיד מצטרף פעם אחת. החשבון נשאר נגיש, כדי שאפשר יהיה לצאת או למחוק.
  const needsClass = !session.profile.classId && !session.role
  const unseen = mine?.filter((i) => !i.ownerSeen).length ?? 0
  const waiting = inbox?.filter((i) => i.status === 'new').length ?? 0

  let page: ReactNode
  if (area === 'account') page = <AccountPage />
  else if (needsClass) page = <JoinClassPage invite={area === 'join' ? first : undefined} />
  else if (area === 'class') page = <ClassPage card={card} />
  else if (area === 'story' && first)
    page = <MissionPage key={`${first}/${second}`} subtopicId={first} challenge={second === 'challenge'} />
  else if (area === 'practice' && first) page = <QuestionPage key={first} subtopicId={first} wanted={second} />
  else if (area === 'practice') page = <PracticePage />
  else if (area === 'messages' && first) page = <InquiryPage key={first} inquiry={mine?.find((i) => i.id === first)} loading={!mine} />
  else if (area === 'messages') page = <MessagesPage inquiries={mine} />
  else if (area === 'admin' && session.role) page = <AdminPage role={session.role} inbox={inbox} tab={first} item={second} />
  else page = <HomePage unseen={unseen} waiting={waiting} />

  const tabs = [
    { id: '', name: 'סטורי מוד', icon: 'M4 20V5m0 0h12l-2 4 2 4H4', badge: 0 },
    { id: 'practice', name: 'תרגול', icon: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', badge: 0 },
    { id: 'class', name: 'הכיתה', icon: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5m10-5h4c0 4-2 5-4 5m-5 3v4m-4 2h8', badge: 0 },
    { id: 'messages', name: 'הודעות', icon: 'M4 5h16v11H10l-5 4v-4H4z', badge: unseen },
    { id: 'account', name: 'חשבון', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-6 8-6s8 1 8 6', badge: 0 },
    ...(session.role
      ? [{ id: 'admin', name: 'ניהול', icon: 'M4 6h16M4 12h16M4 18h16M8 4v4m8 2v4m-6 2v4', badge: waiting }]
      : []),
  ]

  return (
    <div className="app">
      <main>{page}</main>
      {!needsClass && (
        <nav aria-label="ניווט ראשי">
          {tabs.map((t) => (
            <a key={t.id} href={`#/${t.id}`} aria-current={(area === 'story' ? '' : area) === t.id ? 'page' : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={t.icon} />
              </svg>
              <span>{t.name}</span>
              {t.badge > 0 && (
                <b className="badge">
                  {t.badge}
                  <span className="sr"> חדשות</span>
                </b>
              )}
            </a>
          ))}
        </nav>
      )}
    </div>
  )
}
