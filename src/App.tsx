import { useEffect, type ReactNode } from 'react'
import { JoinClassPage } from './account/JoinClassPage'
import { useSession, useSessionState } from './account/session'
import { WelcomePage } from './account/WelcomePage'
import { AdminPage } from './admin/AdminPage'
import { Focus } from './focus/Focus'
import { useMyCard } from './game/card'
import { ClassPage } from './game/ClassPage'
import { HomePage } from './home/HomePage'
import { MePage } from './me/MePage'
import { useInbox, useMyInquiries } from './messages/inquiries'
import { SettingsPage } from './me/SettingsPage'
import { NerdyNote } from './nerdy/NerdyNote'
import { hideSplash } from './nerdy/splash'
import { PracticePage } from './practice/PracticePage'
import { QuestionPage } from './practice/QuestionPage'
import { TryPage } from './practice/TryPage'
import { useRoute } from './shared/router'
import { Badge } from './shared/Tabs'
import { MissionPage } from './story/MissionPage'

export function App() {
  const state = useSessionState()
  const [area, invite] = useRoute()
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
  return (
    <>
      {area === 'try' ? <TryPage back={invite ? `join/${invite}` : ''} /> : out ? <WelcomePage /> : <SignedIn />}
      {/* הכניסה עם גוגל נפתחת בחלון אחר וסוגרת את המסך המלא, ולכן מציעים שוב אחריה */}
      <Focus key={out ? 'out' : 'in'} />
    </>
  )
}

/** ההודעות והחשבון עברו לאזור האישי. קישורים ישנים ממשיכים לעבוד. */
function currentRoute(route: string[]) {
  if (route[0] === 'messages') return ['me', ...route]
  if (route[0] === 'account') return ['me', 'settings']
  return route
}

function SignedIn() {
  const session = useSession()
  const route = currentRoute(useRoute())
  const mine = useMyInquiries(session.user.uid)
  const inbox = useInbox(session)
  const card = useMyCard(session)
  const [area = '', first, second] = route

  // מנהל לא חייב להשתייך לכיתה. תלמיד מצטרף פעם אחת. ההגדרות נשארות נגישות, כדי שאפשר יהיה לצאת או למחוק.
  const needsClass = !session.profile.classId && !session.role
  const unseen = mine?.filter((i) => !i.ownerSeen).length ?? 0
  const waiting = inbox?.filter((i) => i.status === 'new').length ?? 0

  let page: ReactNode
  if (needsClass && area === 'me')
    page = (
      <>
        <p className="crumb">
          <a href="#/">חזרה</a>
        </p>
        <h1>הגדרות</h1>
        <SettingsPage />
      </>
    )
  else if (needsClass) page = <JoinClassPage invite={area === 'join' ? first : undefined} />
  else if (area === 'class') page = <ClassPage />
  else if (area === 'story' && first)
    page = <MissionPage key={first} stageId={first} />
  else if (area === 'practice' && first) page = <QuestionPage key={first} subtopicId={first} wanted={second} />
  else if (area === 'practice') page = <PracticePage />
  else if (area === 'me') page = <MePage page={first} item={second} card={card} inquiries={mine} unseen={unseen} waiting={waiting} />
  else if (area === 'admin' && session.role) page = <AdminPage role={session.role} inbox={inbox} tab={first} item={second} />
  else page = <HomePage />

  const tabs = [
    { id: '', name: 'המפה', icon: 'M4 20V5m0 0h12l-2 4 2 4H4', badge: 0 },
    { id: 'practice', name: 'תרגול', icon: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', badge: 0 },
    { id: 'class', name: 'הכיתה', icon: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5m10-5h4c0 4-2 5-4 5m-5 3v4m-4 2h8', badge: 0 },
    { id: 'me', name: 'האזור שלי', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-6 8-6s8 1 8 6', badge: unseen + waiting },
  ]

  // הניהול נפתח מהאזור האישי, ושלב הוא חלק מהמפה
  const active = area === 'story' ? '' : area === 'admin' ? 'me' : area

  // לא במפה, שיש לה ציורים משלה, ולא באמצע שאלה
  const hasNote = area !== '' && area !== 'story' && area !== 'admin' && !(area === 'practice' && first)

  return (
    <div className="app">
      <main>
        {page}
        {hasNote && <NerdyNote key={route.join('/')} />}
      </main>
      {!needsClass && (
        <nav aria-label="ניווט ראשי">
          {tabs.map((t) => (
            <a key={t.id} href={`#/${t.id}`} aria-current={active === t.id ? 'page' : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={t.icon} />
              </svg>
              <span>{t.name}</span>
              <Badge count={t.badge} />
            </a>
          ))}
        </nav>
      )}
    </div>
  )
}
