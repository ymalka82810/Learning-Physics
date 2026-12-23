import { loadClassStudents, type ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { MenuRow } from '../me/Rows'
import { OWNER_UID } from '../shared/owner'
import { isTeacher } from './chat'
import { useChatNews } from './unread'

/** הכניסות לצ'אט ממסך הכיתה */
export function ChatRows({ classId }: { classId: string }) {
  const session = useSession()
  const news = useChatNews()
  const waiting = news.waiting[classId]?.length ?? 0
  return (
    <ul className="list">
      <MenuRow href={`#/class/chat/${classId}`} icon="messages" name="הצ'אט של הכיתה" badge={news.room[classId]} />
      {isTeacher(session, classId) ? (
        <MenuRow href={`#/admin/${classId}/chat`} icon="person" name="שיחות פרטיות עם תלמידים" badge={waiting} />
      ) : (
        <MenuRow href={`#/class/private/${classId}/${session.user.uid}`} icon="person" name="לכתוב למורה בפרטי" badge={waiting} />
      )}
    </ul>
  )
}

/** עמוד הצ'אט בניהול: הצ'אט הכיתתי, ושיחה פרטית עם כל תלמיד. מי שמחכה לתשובה ראשון. */
export function ChatTab({ info }: { info: ClassInfo }) {
  const { user } = useSession()
  const news = useChatNews()
  const { data: students, error } = useLoaded(() => loadClassStudents(info.id))
  if (error) return <p className="feedback wrong">{error}</p>
  if (!students) return <Loading />
  const waiting = news.waiting[info.id] ?? []
  const lastAt = (uid: string) => {
    const thread = news.threads[info.id]?.find((t) => t.uid === uid)
    return thread ? (thread.at?.toMillis() ?? Infinity) : 0
  }
  const rank = (uid: string) => (waiting.includes(uid) ? 1 : 0)
  const people = students
    .filter((s) => s.uid !== user.uid && s.uid !== OWNER_UID)
    .sort((a, b) => rank(b.uid) - rank(a.uid) || lastAt(b.uid) - lastAt(a.uid))
  return (
    <>
      <ul className="list">
        <MenuRow href={`#/class/chat/${info.id}`} icon="messages" name="הצ'אט של כל הכיתה" badge={news.room[info.id]} />
      </ul>
      <h2>בפרטי</h2>
      {people.length === 0 && <p className="muted">עוד לא הצטרפו תלמידים ל{info.name}.</p>}
      <ul className="list">
        {people.map((s) => {
          const at = lastAt(s.uid)
          return (
            <MenuRow
              key={s.uid}
              href={`#/class/private/${info.id}/${s.uid}`}
              icon="person"
              name={s.name}
              badge={rank(s.uid)}
              value={at > 0 && at < Infinity ? new Date(at).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) : ''}
            />
          )
        })}
      </ul>
    </>
  )
}
