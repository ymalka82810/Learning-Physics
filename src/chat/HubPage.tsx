import { useState } from 'react'
import { loadClasses, loadClassStudents, type ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { useClassName } from '../account/classes'
import { useSession } from '../account/session'
import { MenuRow } from '../me/Rows'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { go } from '../shared/router'
import { OWNER_UID } from '../shared/owner'
import { isTeacher } from './chat'
import { useChatNews } from './unread'

/**
 * כל השיחות במקום אחד, וזו הכניסה היחידה אליהן: קודם הצ'אטים, ולמטה פניות על האתר.
 * siteWaiting: פניות שמחכות. oldNews ו־oldUnread: הודעות לכיתה מלפני שהיה צ'אט.
 */
export function HubPage({ siteWaiting, oldNews, oldUnread }: { siteWaiting: number; oldNews: number; oldUnread: number }) {
  const { profile, role } = useSession()
  // כיתה שלומדים בה ולא מנהלים אותה
  const own = profile.classId && role?.role !== 'head' && !role?.classIds.includes(profile.classId) ? profile.classId : null
  return (
    <>
      <h1>הודעות</h1>
      {own && <StudentChats classId={own} />}
      {role && <TeacherChats />}
      <h2 className="menu-group">האתר</h2>
      <ul className="list">
        <MenuRow href="#/messages/site" icon="weak" name={role ? 'פניות על האתר' : 'צוות האתר: תקלה או רעיון'} badge={siteWaiting} />
        {oldNews > 0 && <MenuRow href="#/messages/old" icon="messages" name="הודעות ישנות לכיתה" badge={oldUnread} />}
      </ul>
    </>
  )
}

function StudentChats({ classId }: { classId: string }) {
  const { user } = useSession()
  const news = useChatNews()
  const name = useClassName(classId)
  return (
    <>
      <h2 className="menu-group">{name ?? 'הכיתה שלי'}</h2>
      <ul className="list">
        <MenuRow href={`#/messages/chat/${classId}`} icon="messages" name="כל הכיתה" badge={news.room[classId]} />
        <MenuRow href={`#/messages/private/${classId}/${user.uid}`} icon="person" name="המורה, בפרטי" badge={news.waiting[classId]?.length} />
      </ul>
    </>
  )
}

function TeacherChats() {
  const { role } = useSession()
  const { data: classes, error } = useLoaded(() => loadClasses(role!))
  if (error) return <p className="feedback wrong">{error}</p>
  if (!classes) return <Loading />
  return classes.map((c) => <ClassChats key={c.id} info={c} />)
}

/** הצ'אט של כיתה אחת למנהל: כל הכיתה, השיחות הפרטיות שכבר יש, ובחירת תלמיד לשיחה חדשה. */
function ClassChats({ info }: { info: ClassInfo }) {
  const session = useSession()
  const { user } = session
  const news = useChatNews()
  const { data: students, error } = useLoaded(() => loadClassStudents(info.id))
  const [all, setAll] = useState(false)
  if (!isTeacher(session, info.id)) return null
  const waiting = news.waiting[info.id] ?? []
  const people = (students ?? []).filter((s) => s.uid !== user.uid && s.uid !== OWNER_UID)
  const threads = (news.threads[info.id] ?? [])
    .filter((t) => people.some((p) => p.uid === t.uid))
    .sort((a, b) => Number(waiting.includes(b.uid)) - Number(waiting.includes(a.uid)) || (b.at?.toMillis() ?? Infinity) - (a.at?.toMillis() ?? Infinity))
  // רק כמה אחרונות, כדי שכיתה אחת לא תדחוף את האחרות מהמסך. מי שמחכה לתשובה תמיד מוצג
  const shown = all ? threads : threads.slice(0, Math.max(5, waiting.length))
  const fresh = people.filter((p) => !threads.some((t) => t.uid === p.uid))
  return (
    <>
      <h2 className="menu-group">{info.name}</h2>
      {error && <p className="feedback wrong">{error}</p>}
      <ul className="list">
        <MenuRow href={`#/messages/chat/${info.id}`} icon="messages" name="כל הכיתה" badge={news.room[info.id]} />
        {shown.map((t) => (
          <MenuRow
            key={t.uid}
            href={`#/messages/private/${info.id}/${t.uid}`}
            icon="person"
            name={`${t.name}, בפרטי`}
            badge={waiting.includes(t.uid) ? 1 : 0}
            value={t.at?.toDate().toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })}
          />
        ))}
      </ul>
      {shown.length < threads.length && (
        <button type="button" className="button small quiet" onClick={() => setAll(true)}>
          כל השיחות ({threads.length})
        </button>
      )}
      {fresh.length > 0 && (
        <Picker
          label="שיחה פרטית חדשה"
          value=""
          options={fresh.map((p) => ({ value: p.uid, name: p.name }))}
          onChange={(uid) => go(`messages/private/${info.id}/${uid}`)}
        />
      )}
    </>
  )
}
