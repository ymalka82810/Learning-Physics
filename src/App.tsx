import { useEffect, type ReactNode } from 'react'
import { normalizeCode } from './account/classes'
import { JoinClassPage } from './account/JoinClassPage'
import { OtherClassPage } from './account/LeaveClass'
import { RequestsContext, useJoinRequests } from './account/requests'
import { usePreview } from './account/preview'
import { useSession, useSessionState } from './account/session'
import { WelcomePage } from './account/WelcomePage'
import { AdminPage } from './admin/AdminPage'
import { ChatPage } from './chat/ChatPage'
import { HubPage } from './chat/HubPage'
import { ChatNewsContext, useAllChatNews } from './chat/unread'
import { Focus } from './focus/Focus'
import { useMyCard } from './game/card'
import { ClassHubPage } from './game/ClassHubPage'
import { ClassPage } from './game/ClassPage'
import { GrovePage } from './game/GrovePage'
import { GamesPage } from './games/GamesPage'
import { PairsPage } from './games/PairsPage'
import { TargetPage } from './games/TargetPage'
import { HelpPage } from './help/HelpPage'
import { HomePage } from './home/HomePage'
import { GuestInfoPage, infoRoute } from './info/InfoPage'
import { isInfo } from './info/pages'
import { MePage } from './me/MePage'
import { NewAward } from './me/NewAward'
import { isUnread, useNews } from './messages/news'
import { OldNewsPage } from './messages/OldNewsPage'
import { SiteChat } from './messages/SiteChat'
import { useMyInquiries } from './messages/inquiries'
import { Avatar, GEAR, PERSON } from './me/Avatar'
import { Loading } from './nerdy/Loading'
import { NerdyNote } from './nerdy/NerdyNote'
import { hideSplash } from './nerdy/splash'
import { CompletionPage } from './practice/CompletionPage'
import { DailyPage } from './practice/DailyPage'
import { ExamPage } from './practice/ExamPage'
import { FormulasPage } from './practice/FormulasPage'
import { MistakesPage } from './practice/MistakesPage'
import { PracticePage } from './practice/PracticePage'
import { QuestionPage } from './practice/QuestionPage'
import { TryPage } from './practice/TryPage'
import { BonusPage } from './understanding/BonusPage'
import { ExtraPage } from './understanding/ExtraPage'
import { PushOffer, usePushRefresh } from './push/PushPage'
import { NavBar, type NavTab } from './shared/NavBar'
import { LeaveDialog } from './shared/LeaveDialog'
import { go, useRoute } from './shared/router'
import { holdForImages } from './shared/screenReady'
import { usePracticeTime, useSolving } from './study/activity'
import { dailyShown, storyShown } from './study/plan'
import { useClassNotation } from './study/useClassNotation'
import { PlanContext, useClassPlan } from './study/useStudyPlan'
import { MissesContext, TasksContext, useAllMisses, useMyTasks, waitingExams, waitingTasks } from './tasks/data'
import { Reminder } from './tasks/Reminder'
import { ClassExamPage } from './tasks/ExamPage'
import { TaskPage } from './tasks/TaskPage'
import { TasksPage } from './tasks/TasksPage'
import { Guide } from './teacher/Guide'
import { PracticeArea } from './teacher/PracticeArea'
import { StoryArea } from './teacher/StoryArea'
import { TeacherHome } from './teacher/TeacherHome'
import { ClassBar } from './teacher/ClassBar'
import { TeacherContext, useTeacherClasses } from './teacher/current'
import { SiteApp, InviteNote } from './site/SiteApp'
import { useClassSummaries } from './site/summary'
import { MissionPage } from './story/MissionPage'
import { chooseView } from './shared/view'
import { StoryPage } from './story/StoryPage'
import { WorldPage } from './story/WorldPage'
import { PageHead } from './shared/PageHead'

export function App() {
  const state = useSessionState()
  const route = useRoute()
  const [area, invite] = route
  const loading = state.status === 'loading'
  useEffect(() => {
    // גם המסך הראשון נחשף רק עם התמונות שלו
    if (!loading) void holdForImages(0).ready.then(hideSplash)
  }, [loading])
  const signedIn = state.status === 'in'
  useEffect(() => {
    // מהתראה: מנהל האתר עובר לניהול או לחשבון שלו, ואז המסך עצמו. בלי להשאיר צעד מיותר ל״אחורה״
    if (area !== 'open' || !signedIn) return
    chooseView(invite === 'site' ? 'site' : 'own')
    window.location.replace(`#/${route.slice(2).map(encodeURIComponent).join('/')}`)
  }, [area, signedIn])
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
      {area === 'try' ? <TryPage back={invite ? `join/${invite}` : ''} /> : !out ? state.view === 'site' ? <SiteApp route={currentRoute(route)} /> : <SignedIn key={state.user.uid} /> : info ? <GuestInfoPage {...info} /> : <WelcomePage />}
      {/* הכניסה עם גוגל נפתחת בחלון אחר וסוגרת את המסך המלא, ולכן מציעים שוב אחריה.
          מי שהגיע מקישור הזמנה נכנס קודם, בלי שום דבר בדרך */}
      {!(out && area === 'join') && <Focus key={out ? 'out' : 'in'} />}
      <LeaveDialog />
    </>
  )
}

/** כל ההודעות במסך אחד, והחשבון באזור האישי. קישורים ישנים ממשיכים לעבוד. */
function currentRoute(route: string[]) {
  if (route[0] === 'me' && route[1] === 'messages') return route[2] ? ['messages', 'site', route[2]] : ['messages']
  if (route[0] === 'admin' && route[1] === 'inbox') return ['messages', 'site', ...route.slice(2)]
  if (route[0] === 'admin' && route[2] === 'chat') return ['messages']
  if (route[0] === 'class' && (route[1] === 'chat' || route[1] === 'private')) return ['messages', ...route.slice(1)]
  // המטלות היו לשונית בניהול
  if (route[0] === 'admin' && route[2] === 'tasks') return ['tasks', 'class', route[1]!, ...route.slice(3)]
  // ציר הלימוד היה לשונית בניהול
  if (route[0] === 'admin' && route[2] === 'plan') return ['practice', 'class', route[1]!]
  // משחק הזוגות היה בתוך התרגול
  if (route[0] === 'practice' && route[1] === 'memory') return ['games', 'pairs']
  if (route[0] === 'account') return ['me', 'settings']
  if (isInfo(route[0])) return ['me', route[0]]
  return route
}

/** האתר של מורה ושל תלמיד. למנהל האתר יש אתר משלו, ב־SiteApp */
function SignedIn() {
  const session = useSession()
  const preview = usePreview()
  const route = currentRoute(useRoute())
  const mine = useMyInquiries(session.user.uid)
  const news = useNews(session)
  const card = useMyCard(session)
  const plan = useClassPlan(session.profile.classId)
  const tasks = useMyTasks(session)
  const misses = useAllMisses(session)
  const chats = useAllChatNews(session)
  const requests = useJoinRequests(session.role)
  const [area = '', first, second, third] = route
  // כיתה שכתובה בכתובת נעשית הכיתה של המורה
  const teacher = useTeacherClasses(session.role, area === 'admin' ? first : first === 'class' || (area === 'messages' && (first === 'chat' || first === 'private')) ? second : undefined)
  const classId = teacher.info?.id
  // הבדיחות של נושאים נפתחות לפי מה שפתוח לכיתה: אצל מורה זו הכיתה שבראש המסך
  const teacherPlan = useClassPlan(session.role ? (classId ?? null) : null)
  // הסימונים לפי הכיתה שבראש המסך, ואצל תלמיד לפי הכיתה שלו
  useClassNotation(session.role ? (classId ?? null) : session.profile.classId)
  // המספרים הכלליים של הכיתה, שמנהל האתר רואה
  useClassSummaries(session.demo ? null : session.role)
  // כמה דברים מחכים למורה בכל כיתה: בקשות הצטרפות, הודעות ותשובות לא נכונות
  const waitingIn = (id: string) => requests.filter((r) => r.classId === id && r.status === 'waiting').length
  const chatIn = (id: string) => (chats.room[id] ?? 0) + (chats.waiting[id]?.length ?? 0)
  const perClass = Object.fromEntries((teacher.classes ?? []).map((c) => [c.id, waitingIn(c.id) + chatIn(c.id) + (misses.fresh[c.id] ?? 0)]))
  const elsewhere = Object.entries(perClass).reduce((sum, [id, n]) => (id === classId ? sum : sum + n), 0)
  const waiting = classId ? waitingIn(classId) : 0
  // זמן תרגול נמדד רק כשיש שאלה על המסך, ורק למי שבכיתה
  const solving = useSolving()
  usePushRefresh()
  usePracticeTime(session.user.uid, session.profile.classId !== null && solving)

  // מנהל לא חייב להשתייך לכיתה. תלמיד מצטרף פעם אחת. ההגדרות נשארות נגישות, כדי שאפשר יהיה לצאת או למחוק.
  const needsClass = !session.profile.classId && !session.actualRole
  // תשובות של צוות האתר שעוד לא נקראו
  const siteWaiting = mine?.filter((i) => !i.ownerSeen).length ?? 0
  // אצל מורה רק מה ששייך לכיתה שבראש המסך, ולכיתה שבה הוא עצמו לומד
  const shownNews = session.role ? news.filter((n) => n.classId === classId || n.classId === session.profile.classId) : news
  const oldUnread = shownNews.filter((n) => n.uid !== session.user.uid && isUnread(n, session.profile.newsSeen)).length
  const chatUnread = session.role ? [...new Set([classId, session.profile.classId])].reduce((sum, id) => sum + (id ? chatIn(id) : 0), 0) : chats.total
  // פניות על האתר נמצאות בהגדרות, ולכן הן לא נספרות עם ההודעות של הכיתה
  const unread = chatUnread + oldUnread
  // פנייה לאתר: כל אחד נכנס ישר לשיחה שלו
  const siteOpen = area === 'messages' && first === 'site'
  // קישור עזרה שנפתח מתוך שיחה
  const helpAt = area === 'messages' ? (first === 'chat' ? 3 : first === 'private' ? 4 : 0) : 0
  const helpId = helpAt && route[helpAt] === 'question' ? route[helpAt + 1] : undefined
  const chatOpen = siteOpen || (!helpId && area === 'messages' && !!second && (first === 'chat' || (first === 'private' && !!third)))

  const home = session.role ? <TeacherHome /> : <HomePage />
  let page: ReactNode
  // הודעות פתוחות גם למי שעוד לא בכיתה, כי מנהל ראשי יכול לכתוב גם לו
  let messages: ReactNode
  if (siteOpen) messages = <SiteChat uid={session.user.uid} inquiries={mine} admin={false} />
  else if (helpId) messages = <HelpPage key={route.join('/')} place={{ classId: second!, uid: first === 'private' ? third : undefined }} messageId={helpId} />
  else if (chatOpen) messages = <ChatPage key={route.join('/')} classId={second!} uid={first === 'private' ? third : undefined} />
  else if (first === 'old')
    messages = (
      <>
        <PageHead came to="messages" place="כל ההודעות" title="הודעות ישנות לכיתה" />
        <OldNewsPage news={shownNews} />
      </>
    )
  else messages = <HubPage oldNews={shownNews.length} oldUnread={oldUnread} />

  if (area === 'messages') page = messages
  // בכיתה לדוגמה לא מצטרפים ולא יוצאים
  else if (area === 'join' && session.demo) page = <InviteNote />
  else if (needsClass && area === 'me') page = <MePage page={first} card={card} needsClass siteWaiting={siteWaiting} />
  else if (area === 'join' && first && session.profile.classId)
    // מיד אחרי ההצטרפות הקישור עוד מוצג לרגע
    page = session.profile.joinCode === normalizeCode(first) ? home : <OtherClassPage />
  else if (needsClass || (area === 'join' && first)) page = <JoinClassPage invite={area === 'join' ? first : undefined} />
  else if (area === 'class') page = first === 'ranking' ? <ClassPage /> : first === 'grove' ? <GrovePage /> : <ClassHubPage unread={unread} waiting={waiting} elsewhere={elsewhere} />
  // למורה אזור משלו: הוא קובע מה פתוח ורואה תוצאות, ולא משחק ומתרגל
  else if (session.role && (area === 'story' || area === 'bonus')) page = <StoryArea />
  else if (session.role && area === 'practice') page = <PracticeArea />
  else if (session.role && area === 'guide') page = <Guide />
  else if (preview && !session.role && area === 'games') page = first === 'pairs' ? <PairsPage key={second ?? ''} topicId={second} /> : first === 'target' ? <TargetPage /> : <GamesPage />
  // מה שהמורה הסתיר לא נפתח גם מקישור ישן
  else if (plan === undefined && (area === 'story' || area === 'bonus' || (area === 'practice' && first === 'daily'))) page = <Loading />
  else if ((area === 'story' || area === 'bonus') && !storyShown(plan!)) page = home
  else if (area === 'story' && first === 'world') page = <WorldPage key={second} number={Number(second)} />
  else if (area === 'story' && first)
    page = <MissionPage key={first} stageId={first} />
  else if (area === 'story') page = <StoryPage />
  else if (area === 'bonus' && first) page = <BonusPage key={first} bonusId={first} />
  else if (area === 'practice' && first === 'extra') page = <CompletionPage />
  else if (area === 'practice' && first === 'types') page = <ExtraPage key={second ?? ''} skillId={second} />
  else if (area === 'practice' && first === 'daily') page = dailyShown(plan!) ? <DailyPage /> : <PracticePage />
  else if (area === 'practice' && first === 'exam') page = <ExamPage />
  else if (area === 'practice' && first === 'mistakes') page = <MistakesPage />
  else if (area === 'practice' && first === 'formulas') page = <FormulasPage slug={second} />
  else if (area === 'practice' && first) page = <QuestionPage key={first} subtopicId={first} wanted={second} />
  else if (area === 'practice') page = <PracticePage />
  else if (area === 'tasks') page = first === 'class' ? <TasksPage item={third} path={route.slice(4)} />
    : first?.startsWith('exam-') ? <ClassExamPage key={first} examId={first.slice(5)} />
    : first === 'exams' ? <TasksPage item="exams" />
    : first ? <TaskPage key={first} taskId={first} /> : <TasksPage />
  else if (area === 'me') page = <MePage page={first} card={card} siteWaiting={siteWaiting} />
  // key: כשמשתנות הכיתות שמלמדים, הרשימה שכבר נטענה לא נשארת על המסך
  else if (area === 'admin' && session.role) page = <AdminPage key={session.role.classIds.join()} role={session.role} path={route.slice(1)} />
  else page = home

  // לכל המשבצות של אזור כפתור אחד בסרגל
  const active = area === 'games' || area === 'story' || area === 'bonus' || area === 'practice' || area === 'tasks' || area === 'guide' ? '' : area === 'messages' && first === 'site' ? 'me' : area === 'messages' || area === 'admin' ? 'class' : area

  // התמונה של המשתמש בסרגל. כשכבר נמצאים באזור שלו, לחיצה עליה מחליפה בין שני המסכים
  const onSettings = !session.role && active === 'me' && first === 'settings'
  const meLink = !session.role && area === 'me' && !first ? '#/me/settings' : '#/me'

  const drawn = (path: string) => (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} />
    </svg>
  )
  const tabs: NavTab[] = [
    { id: '', name: session.role ? 'מלמדים' : 'לומדים', href: '#/', picture: drawn('M12 6.5C9.5 4.5 6 4 3 4.5v14c3-.5 6.5 0 9 2 2.5-2 6-2.5 9-2v-14c-3-.5-6.5 0-9 2zM12 6.5v14'), badge: waitingTasks(tasks) + waitingExams(tasks) + (classId ? (misses.fresh[classId] ?? 0) : 0) },
    { id: 'class', name: 'הכיתה', href: '#/class', picture: drawn('M7 4h10v5a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5m10-5h4c0 4-2 5-4 5m-5 3v4m-4 2h8'), badge: unread + waiting + elsewhere },
    {
      id: 'me',
      name: onSettings ? 'הגדרות' : 'האזור שלי',
      href: meLink,
      picture: <Avatar photo={session.profile.photo} name={session.profile.name} icon={onSettings ? PERSON : GEAR} size="small" />,
      badge: siteWaiting,
    },
  ]

  // לא במפה, שיש לה ציורים משלה, ולא באמצע שאלה או צ'אט
  const hasNote = !(session.role && (area === 'practice' || area === 'tasks')) && area !== 'story' && area !== 'bonus' && area !== 'admin' && area !== 'guide' && !isInfo(first) && !((area === 'practice' || area === 'tasks' || area === 'games') && first && first !== 'class') && !chatOpen && !helpId

  return (
    <div className="app">
      <main>
        <TeacherContext value={teacher}>
        {/* בצ'אט הפתוח כל המסך הוא שלו, ושם כתוב עם מי מדברים */}
        {session.role && !chatOpen && (
          <ClassBar
            count={perClass}
            onPick={area === 'admin' ? (id) => go(`admin/${id}/${second && second !== 'student' ? second : 'students'}`) : undefined}
          />
        )}
        <PlanContext value={plan}>
          <TasksContext value={tasks}>
            <MissesContext value={misses}>
            <ChatNewsContext value={chats}>
              <RequestsContext value={requests}>
                {area === '' && !needsClass && <PushOffer />}
                {page}
              </RequestsContext>
            </ChatNewsContext>
            </MissesContext>
          </TasksContext>
        </PlanContext>
        </TeacherContext>
        <TasksContext value={tasks}>
          <Reminder openTask={area === 'tasks' ? first : undefined} />
        </TasksContext>
        {hasNote && <NerdyNote key={route.join('/')} plan={session.role ? teacherPlan : plan} />}
      </main>
      {/* למורה אין גביעים וקלפים, כי הוא לא משחק */}
      {!session.role && <NewAward />}
      {!needsClass && <NavBar tabs={tabs} active={active} />}
    </div>
  )
}
