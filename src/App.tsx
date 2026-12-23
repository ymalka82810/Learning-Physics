import { useEffect, type ReactNode } from 'react'
import { normalizeCode } from './account/classes'
import { JoinClassPage } from './account/JoinClassPage'
import { OtherClassPage } from './account/LeaveClass'
import { useSession, useSessionState } from './account/session'
import { WelcomePage } from './account/WelcomePage'
import { AdminPage } from './admin/AdminPage'
import { ChatPage } from './chat/ChatPage'
import { ChatNewsContext, useAllChatNews } from './chat/unread'
import { Focus } from './focus/Focus'
import { useMyCard } from './game/card'
import { ClassPage } from './game/ClassPage'
import { HomePage } from './home/HomePage'
import { GuestInfoPage, infoRoute } from './info/InfoPage'
import { isInfo } from './info/pages'
import { MePage } from './me/MePage'
import { isUnread, useNews } from './messages/news'
import { useInbox, useMyInquiries } from './messages/inquiries'
import { Avatar, GEAR, PERSON } from './me/Avatar'
import { NerdyNote } from './nerdy/NerdyNote'
import { hideSplash } from './nerdy/splash'
import { DailyPage } from './practice/DailyPage'
import { PracticePage } from './practice/PracticePage'
import { QuestionPage } from './practice/QuestionPage'
import { TryPage } from './practice/TryPage'
import { NavBar, type NavTab } from './shared/NavBar'
import { useRoute } from './shared/router'
import { usePracticeTime } from './study/activity'
import { PlanContext, useClassPlan } from './study/useStudyPlan'
import { MissionPage } from './story/MissionPage'

export function App() {
  const state = useSessionState()
  const route = useRoute()
  const [area, invite] = route
  const loading = state.status === 'loading'
  useEffect(() => {
    if (!loading) hideSplash()
  }, [loading])
  // מסך הפתיחה ב־index.html מכסה את הכול עד שיודעים מי נכנס
  if (loading) return null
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
  const out = state.status === 'out'
  const info = infoRoute(route)
  return (
    <>
      {area === 'try' ? <TryPage back={invite ? `join/${invite}` : ''} /> : !out ? <SignedIn /> : info ? <GuestInfoPage {...info} /> : <WelcomePage />}
      {/* הכניסה עם גוגל נפתחת בחלון אחר וסוגרת את המסך המלא, ולכן מציעים שוב אחריה */}
      <Focus key={out ? 'out' : 'in'} />
    </>
  )
}

/** ההודעות והחשבון עברו לאזור האישי. קישורים ישנים ממשיכים לעבוד. */
function currentRoute(route: string[]) {
  if (route[0] === 'messages') return ['me', ...route]
  if (route[0] === 'admin' && route[1] === 'inbox') return ['me', 'messages', ...route.slice(2)]
  if (route[0] === 'account') return ['me', 'settings']
  if (isInfo(route[0])) return ['me', route[0]]
  return route
}

function SignedIn() {
  const session = useSession()
  const route = currentRoute(useRoute())
  const mine = useMyInquiries(session.user.uid)
  const inbox = useInbox(session)
  const news = useNews(session)
  const card = useMyCard(session)
  const plan = useClassPlan(session.profile.classId)
  const chats = useAllChatNews(session)
  const [area = '', first, second, third] = route
  // זמן תרגול נמדד רק בתוך שלב, הסבר או שאלה, ורק למי שבכיתה
  usePracticeTime(session.user.uid, session.profile.classId !== null && (area === 'story' || area === 'practice') && !!first)

  // מנהל לא חייב להשתייך לכיתה. תלמיד מצטרף פעם אחת. ההגדרות נשארות נגישות, כדי שאפשר יהיה לצאת או למחוק.
  const needsClass = !session.profile.classId && !session.role
  // אצל מנהל מחכות פניות שלא נענו, ואצל תלמיד תשובות והודעות לכיתה שלא נקראו
  const unread = session.role
    ? (inbox?.filter((i) => i.status !== 'answered').length ?? 0)
    : (mine?.filter((i) => !i.ownerSeen).length ?? 0) + news.filter((n) => isUnread(n, session.profile.newsSeen)).length

  let page: ReactNode
  if (needsClass && area === 'me')
    page = <MePage page={first} card={card} inquiries={mine} news={news} unread={unread} needsClass />
  else if (area === 'join' && first && session.profile.classId)
    // מיד אחרי ההצטרפות הקישור עוד מוצג לרגע
    page = session.profile.joinCode === normalizeCode(first) ? <HomePage /> : <OtherClassPage />
  else if (needsClass || (area === 'join' && first)) page = <JoinClassPage invite={area === 'join' ? first : undefined} />
  else if (area === 'class' && second && (first === 'chat' || (first === 'private' && third)))
    page = <ChatPage key={route.join('/')} classId={second} uid={first === 'private' ? third : undefined} />
  else if (area === 'class') page = <ClassPage />
  else if (area === 'story' && first)
    page = <MissionPage key={first} stageId={first} />
  else if (area === 'practice' && first === 'daily') page = <DailyPage />
  else if (area === 'practice' && first) page = <QuestionPage key={first} subtopicId={first} wanted={second} />
  else if (area === 'practice') page = <PracticePage />
  else if (area === 'me') page = <MePage page={first} item={second} card={card} inquiries={session.role ? inbox : mine} news={news} unread={unread} />
  else if (area === 'admin' && session.role) page = <AdminPage role={session.role} path={route.slice(1)} />
  else page = <HomePage />

  // הניהול נפתח מהאזור האישי, ושלב הוא חלק מהמפה
  const active = area === 'story' ? '' : area === 'admin' ? 'me' : area

  // התמונה של המשתמש בסרגל. כשכבר נמצאים באזור שלו, לחיצה עליה מחליפה בין שני המסכים
  const onSettings = active === 'me' && first === 'settings'
  const meLink = area === 'me' && !first ? '#/me/settings' : '#/me'

  const drawn = (path: string) => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  )
  const tabs: NavTab[] = [
    { id: '', name: 'סיפור', href: '#/', picture: drawn('M3 6.5l6-3 6 3 6-3v14l-6 3-6-3-6 3zM9 3.5v14M15 6.5v14'), badge: 0 },
    { id: 'practice', name: 'תרגול', href: '#/practice', picture: drawn('M4 20h4L19 9l-4-4L4 16zM13 7l4 4'), badge: 0 },
    { id: 'class', name: 'הכיתה', href: '#/class', picture: drawn('M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5m10-5h4c0 4-2 5-4 5m-5 3v4m-4 2h8'), badge: chats.total },
    {
      id: 'me',
      name: onSettings ? 'הגדרות' : 'האזור שלי',
      href: meLink,
      picture: <Avatar photo={session.profile.photo} name={session.profile.name} icon={onSettings ? PERSON : GEAR} size="small" />,
      badge: unread,
    },
  ]

  // לא במפה, שיש לה ציורים משלה, ולא באמצע שאלה או צ'אט
  const hasNote = area !== '' && area !== 'story' && area !== 'admin' && !isInfo(first) && !((area === 'practice' || area === 'class') && first)

  return (
    <div className="app">
      <main>
        <PlanContext value={plan}>
          <ChatNewsContext value={chats}>{page}</ChatNewsContext>
        </PlanContext>
        {hasNote && <NerdyNote key={route.join('/')} />}
      </main>
      {!needsClass && <NavBar tabs={tabs} active={active} />}
    </div>
  )
}
