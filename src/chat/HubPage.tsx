import { loadClassStudents, type ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { useClassName } from '../account/classes'
import { useSession } from '../account/session'
import { MenuRow } from '../me/Rows'
import { Empty, Framed } from '../shared/Framed'
import { PageHead } from '../shared/PageHead'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { go } from '../shared/router'
import { TalkRow } from '../messages/TalkRow'
import { listTime } from '../messages/timeline'
import { useTeacher } from '../teacher/current'
import { chatRoute, isMine, isTeacher, previewText, useLastMessage, type ChatPlace } from './chat'
import { fromEarlierTeacher } from './handover'
import { WallRow } from './WallRow'
import { useChatNews, type Thread } from './unread'

/**
 * כל השיחות של הכיתה במקום אחד, וזו הכניסה היחידה אליהן. פניות על האתר לא כאן, אלא בהגדרות.
 * oldNews ו־oldUnread: הודעות לכיתה מלפני שהיה צ'אט.
 */
export function HubPage({ oldNews, oldUnread }: { oldNews: number; oldUnread: number }) {
  const { profile, role } = useSession()
  // כיתה שלומדים בה ולא מנהלים אותה
  const own = profile.classId && !role?.classIds.includes(profile.classId) ? profile.classId : null
  return (
    <Framed>
      <PageHead to="class" place="הכיתה" title="הודעות" />
      {own && <StudentChats classId={own} />}
      {role && <TeacherChats />}
      {!own && !role && <Empty picture="house">הצ'אט נפתח כשמצטרפים לכיתה.</Empty>}
      {(own || role || oldNews > 0) && (
        <ul className="list cards">
          {(own || role) && <WallRow />}
          {oldNews > 0 && <MenuRow href="#/messages/old" icon="messages" name="הודעות ישנות לכיתה" badge={oldUnread} />}
        </ul>
      )}
    </Framed>
  )
}

function StudentChats({ classId }: { classId: string }) {
  const { user } = useSession()
  const news = useChatNews()
  const name = useClassName(classId)
  return (
    <>
      <h2 className="menu-group">{name ?? 'הכיתה שלי'}</h2>
      <ul className="list cards">
        <MenuRow href={`#/messages/chat/${classId}`} icon="messages" name="כל הכיתה" badge={news.room[classId]} note={news.tagged[classId] ? 'תייגו אותך' : undefined} />
        <PrivateRow
          place={{ classId, uid: user.uid }}
          name="המורה, בפרטי"
          face="מ"
          thread={news.threads[classId]?.[0]}
          unread={!!news.waiting[classId]?.length}
          asTeacher={false}
        />
      </ul>
    </>
  )
}

function TeacherChats() {
  const { info, classes, error } = useTeacher()
  if (error) return <p className="feedback wrong">{error}</p>
  if (!classes) return <Loading />
  return info && <ClassChats key={info.id} info={info} />
}

/** הצ'אט של כיתה אחת למנהל: כל הכיתה, כל השיחות הפרטיות שנפתחו, ובחירת תלמיד לשיחה חדשה. */
function ClassChats({ info }: { info: ClassInfo }) {
  const session = useSession()
  const { user } = session
  const news = useChatNews()
  const { data: students, error } = useLoaded(() => loadClassStudents(info.id))
  if (!isTeacher(session, info.id)) return null
  const waiting = news.waiting[info.id] ?? []
  // כל שיחה שנספרת בתג חייבת להופיע כאן, גם של מי שעזב את הכיתה וגם של מנהל האתר בכיתה לדוגמה
  const threads = [...(news.threads[info.id] ?? [])].sort((a, b) => (b.at?.toMillis() ?? Infinity) - (a.at?.toMillis() ?? Infinity))
  const fresh = (students ?? []).filter((s) => s.uid !== user.uid && !threads.some((t) => t.uid === s.uid))
  return (
    <>
      <h2 className="menu-group">{info.name}</h2>
      {error && <p className="feedback wrong">{error}</p>}
      <ul className="list cards">
        <MenuRow href={`#/messages/chat/${info.id}`} icon="messages" name="כל הכיתה" badge={news.room[info.id]} note={news.tagged[info.id] ? 'תייגו אותך' : undefined} />
      </ul>
      {threads.length > 0 && (
        <>
          <h2 className="menu-group">שיחות פרטיות</h2>
          <ul className="list cards">
            {threads.map((t) => (
              <PrivateRow key={t.uid} place={{ classId: info.id, uid: t.uid }} name={t.name} thread={t} unread={waiting.includes(t.uid)} asTeacher />
            ))}
          </ul>
        </>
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

function PrivateRow({ place, name, face, thread, unread, asTeacher }: { place: ChatPlace; name: string; face?: string; thread?: Thread; unread: boolean; asTeacher: boolean }) {
  const { user } = useSession()
  const last = useLastMessage(place)
  // ההודעה האחרונה של מורה קודם: כל השיחה מוסתרת מהמורה של עכשיו, גם התוכן וגם השעה
  const hidden = asTeacher && !!last && fromEarlierTeacher(last, user.uid)
  const preview = hidden ? '' : last ? `${isMine(last, user.uid, asTeacher) ? 'את/ה: ' : ''}${previewText(last)}` : thread ? '' : 'אפשר לכתוב למורה בפרטי'
  return <TalkRow href={`#/${chatRoute(place)}`} name={name} face={face} preview={preview} time={thread && !hidden ? listTime(thread.at?.toDate()) : ''} unread={unread} />
}
