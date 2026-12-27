import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useRef, useState } from 'react'
import { useClassName } from '../account/classes'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { db } from '../shared/firebase'
import type { Profile } from '../shared/types'
import { ActionBar } from './ActionBar'
import { actionsFor } from './actions'
import { Bubble } from './Bubble'
import { isFromOtherSide, isMine, isTeacher, messagePath, removeMessage, seenKey, sweepExpired, useMessages, type ChatPlace, type Message } from './chat'
import './chat.css'
import { MessageInfo } from './MessageInfo'
import { react } from './reactionData'
import { markReceipt, recipients, tickOf, useCheckedReceipts, useClassmates, useReceipts } from './receipts'
import { Composer, type About } from './Composer'
import { sinceEarlierTeacher } from './handover'
import { useKeyboardFit } from './useKeyboardFit'
import { markChatSeen, seenAt } from './unread'
import { useWall } from './wall'
import { Wallpaper } from './Wallpaper'
import { BackButton } from '../shared/PageHead'

const dayName = (m: Message) => m.at?.toDate().toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }) ?? ''

/** צ'אט פתוח, על כל המסך. uid: התלמיד בשיחה פרטית. */
export function ChatPage({ classId, uid }: ChatPlace) {
  const session = useSession()
  const place: ChatPlace = { classId, uid }
  const teacher = isTeacher(session, classId)
  const className = useClassName(classId)
  const student = useStudent(place, teacher)
  const room = useMessages(place)
  const [wall] = useWall(session.profile.awards)
  const { error } = room
  const messages = room.messages && uid && teacher ? sinceEarlierTeacher(room.messages, session.user.uid) : room.messages
  // כשמשהו הוסתר, כל מה שלפניו מוסתר גם הוא, ואין מה לטעון אחורה
  const more = messages?.length === room.messages?.length ? room.more : null
  const screen = useKeyboardFit()
  const [seenBefore] = useState(() => seenAt(session.profile.chatSeen, seenKey(place)))
  useSeen(place, messages, teacher)
  useEffect(() => void sweepExpired(place, teacher).catch(console.warn), [])
  const list = useRef<HTMLDivElement>(null)
  const [far, setFar] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [about, setAbout] = useState<About | null>(null)
  const [info, setInfo] = useState<Message | null>(null)
  const mineShown = messages?.filter((m) => isMine(m, session.user.uid, teacher)) ?? []
  const inRoom = !uid && mineShown.length > 0
  const live = useReceipts(place, uid !== undefined)
  const checked = useCheckedReceipts(place, inRoom, Date.now() - (mineShown.at(-1)?.at?.toMillis() ?? 0) < 10 * 60_000)
  const receipts = uid ? live : checked
  const classmates = useClassmates(classId, session.user.uid, inRoom)

  const title = !uid ? (className ?? 'הכיתה') : teacher ? (student?.name ?? '') : 'שיחה עם המורה'
  const note = !uid ? 'כל הכיתה והמורה' : teacher ? `בפרטי. רואים רק התלמיד ומורי הכיתה` : 'בפרטי. רואים רק אתם ומורי הכיתה'
  const gone = uid !== undefined && teacher && student !== null && student.classId !== classId
  // ״חדשות״ מסומן פעם אחת, לפני ההודעה הראשונה שלא נקראה
  const firstNew = seenBefore > 0 ? messages?.find((m) => isFromOtherSide(m, place, session.user.uid, teacher) && (m.at?.toMillis() ?? 0) > seenBefore)?.id : undefined

  const selected = messages?.find((m) => m.id === selectedId)
  const can = (m: Message) => actionsFor(m, { uid: session.user.uid, teacher, closed: gone })
  const start = (to: About['to'], message: Message) => {
    setSelectedId(null)
    setAbout({ to, message })
  }
  const unselect = () => {
    document.getElementById(`msg-${selectedId}`)?.focus({ preventScroll: true })
    setSelectedId(null)
  }
  const pick = (m: Message, emoji: string) => {
    setSelectedId(null)
    react(session, messagePath(place, m.id), emoji, m.reactions?.[session.user.uid]?.emoji).catch(console.error)
  }
  const tick = (m: Message) => {
    if (!receipts || !m.at || !isMine(m, session.user.uid, teacher)) return undefined
    // בכיתה: כל התלמידים. בפרטי: הודעה של מורה מחכה לתלמיד, והודעה של תלמיד למורה כלשהו
    const who = uid ? (m.fromAdmin ? [uid] : []) : (classmates?.map((c) => c.uid).filter((id) => id !== m.uid) ?? null)
    return tickOf(recipients(receipts, place, m, m.at.toMillis()), who)
  }

  return (
    // לחיצה מחוץ להודעות ולבר מבטלת את הסימון
    <div className="chat" ref={screen} onClick={(e) => selectedId && !(e.target as Element).closest('.msg-box, .chat-actions, dialog') && setSelectedId(null)}>
      <header>
        {selected && (
          <ActionBar
            can={can(selected)}
            mine={isMine(selected, session.user.uid, teacher)}
            onClose={unselect}
            onReply={() => start('reply', selected)}
            onCopy={() => void navigator.clipboard.writeText(selected.text).then(unselect, console.error)}
            onEdit={() => start('edit', selected)}
            onRemove={() => removeMessage(place, selected)}
            // פרטי קריאה רואים על מה שכתבתי, כמו בוואטסאפ
            onInfo={isMine(selected, session.user.uid, teacher) && !selected.pending ? () => (setInfo(selected), setSelectedId(null)) : null}
          />
        )}
        <BackButton to="messages" came />
        <div>
          <h1>{title}</h1>
          {/* מורה של כמה כיתות צריך לדעת באיזו מהן הוא כותב, כי הפס שמעל שאר המסכים לא מוצג כאן */}
          <small>{teacher && uid && className ? `${className}. ${note}` : note}</small>
        </div>
      </header>
      <Wallpaper wall={!teacher && !uid ? wall : 'physics'} />
      <div className="chat-scroll" ref={list} onScroll={(e) => setFar(e.currentTarget.scrollTop < -400)}>
        <div className="chat-list">
          {more && (
            <button type="button" className="chat-more" onClick={more}>
              הודעות קודמות
            </button>
          )}
          {error && <p className="feedback wrong">{error}</p>}
          {!messages && !error && <Loading />}
          {messages?.length === 0 && <p className="chat-day">{uid ? 'עוד אין הודעות. אפשר להתחיל.' : 'עוד אין הודעות. מי שובר את ההתמדה?'}</p>}
          {messages?.map((m, i) => {
            const before = messages[i - 1]
            const newDay = !before || dayName(before) !== dayName(m)
            return (
              <div key={m.id} className="chat-line">
                {newDay && <p className="chat-day">{dayName(m)}</p>}
                {m.id === firstNew && <p className="chat-day chat-new">הודעות חדשות</p>}
                <Bubble
                  message={m}
                  place={place}
                  teacher={teacher}
                  first={newDay || before.uid !== m.uid || before.fromAdmin !== m.fromAdmin}
                  selected={m.id === selectedId}
                  quoted={m.reply ? messages.find((other) => other.id === m.reply) : undefined}
                  canReply={can(m).reply}
                  onSelect={() => setSelectedId(m.id === selectedId ? null : m.id)}
                  onReply={() => start('reply', m)}
                  onReact={can(m).reply ? (emoji) => pick(m, emoji) : null}
                  tick={tick(m)}
                />
              </div>
            )
          })}
        </div>
      </div>
      {info && <MessageInfo message={info} place={place} onClose={() => setInfo(null)} />}
      {far && (
        <button type="button" className="chat-down" aria-label="להודעה האחרונה" onClick={() => list.current?.scrollTo({ top: 0, behavior: 'smooth' })}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 5l6 6 6-6M6 12l6 6 6-6" />
          </svg>
        </button>
      )}
      {gone ? (
        <p className="chat-closed">התלמיד כבר לא בכיתה, ולכן אי אפשר לכתוב כאן.</p>
      ) : (
        <Composer
          place={place}
          teacher={teacher}
          polls={teacher && !uid}
          studentName={teacher ? (student?.name ?? '') : session.profile.name}
          ready={!uid || !teacher || student !== null}
          // הודעה שנמחקה בינתיים כבר אין על מה להגיב
          about={about && messages?.some((m) => m.id === about.message.id) ? about : null}
          onAboutDone={() => setAbout(null)}
          onSent={() => list.current?.scrollTo({ top: 0 })}
        />
      )}
    </div>
  )
}

/** השם והכיתה של התלמיד בשיחה פרטית. רק מנהל צריך לטעון אותם. */
function useStudent({ uid }: ChatPlace, teacher: boolean) {
  const [student, setStudent] = useState<{ name: string; classId: string | null } | null>(null)
  useEffect(() => {
    if (!uid || !teacher) return
    let active = true
    getDoc(doc(db, 'users', uid)).then(
      (s) => {
        const data = s.data() as Profile | undefined
        if (active) setStudent({ name: data?.name ?? 'תלמיד שעזב', classId: data?.classId ?? null })
      },
      // אין הרשאה לפרופיל של מי שעבר לכיתה אחרת
      () => active && setStudent({ name: 'תלמיד שעזב', classId: null }),
    )
    return () => {
      active = false
    }
  }, [uid, teacher])
  return student
}

/** מסמן שהצ'אט נקרא: כשמוצגת הודעה חדשה של מישהו אחר, וגם ביציאה ובחזרה למסך. */
function useSeen(place: ChatPlace, messages: Message[] | null, teacher: boolean) {
  const session = useSession()
  const { user } = session
  const last = messages?.findLast((m) => isFromOtherSide(m, place, user.uid, teacher))?.at?.toMillis() ?? 0
  const latest = useRef(0)
  latest.current = last
  const marked = useRef(0)
  const { chatSeen } = useSession().profile
  const seen = useRef(0)
  seen.current = seenAt(chatSeen, seenKey(place))
  const mark = () => {
    if (latest.current <= Math.max(marked.current, seen.current)) return
    marked.current = latest.current
    markChatSeen(user.uid, place).catch(console.error)
    markReceipt(session, place, 'read', latest.current)
  }
  // בכל הודעה חדשה שמוצגת, ולא רק ביציאה: מי שסוגר את האתר מתוך הצ'אט לא תמיד מגיע ליציאה
  useEffect(() => {
    if (messages !== null && !document.hidden) mark()
  }, [last])
  useEffect(() => {
    const changed = () => mark()
    document.addEventListener('visibilitychange', changed)
    return () => {
      document.removeEventListener('visibilitychange', changed)
      mark()
    }
  }, [])
}
