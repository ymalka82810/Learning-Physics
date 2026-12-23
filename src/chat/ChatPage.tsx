import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useClassName } from '../account/classes'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { db } from '../shared/firebase'
import type { Profile } from '../shared/types'
import { Bubble } from './Bubble'
import { isTeacher, seenKey, sweepExpired, useMessages, type ChatPlace, type Message } from './chat'
import './chat.css'
import { Composer } from './Composer'
import { markChatSeen, seenAt } from './unread'
import { Wallpaper } from './Wallpaper'

const dayName = (m: Message) => m.at?.toDate().toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }) ?? ''

/** צ'אט פתוח, על כל המסך. uid: התלמיד בשיחה פרטית. */
export function ChatPage({ classId, uid }: ChatPlace) {
  const session = useSession()
  const place: ChatPlace = { classId, uid }
  const teacher = isTeacher(session, classId)
  const className = useClassName(classId)
  const student = useStudent(place, teacher)
  const { messages, error, more } = useMessages(place)
  const screen = useKeyboardFit()
  const [seenBefore] = useState(() => seenAt(session.profile.chatSeen, seenKey(place)))
  useSeen(place, messages)
  useEffect(() => void sweepExpired(place).catch(console.warn), [])
  const list = useRef<HTMLDivElement>(null)
  const [far, setFar] = useState(false)

  const title = !uid ? (className ?? 'הכיתה') : teacher ? (student?.name ?? '') : 'שיחה עם המורה'
  const note = !uid ? 'כל הכיתה והמורה' : teacher ? `בפרטי. רואים רק התלמיד ומנהלי הכיתה` : 'בפרטי. רואים רק אתם ומנהלי הכיתה'
  const gone = uid !== undefined && teacher && student !== null && student.classId !== classId
  // ״חדשות״ מסומן פעם אחת, לפני ההודעה הראשונה שלא נקראה
  const firstNew = seenBefore > 0 ? messages?.find((m) => m.uid !== session.user.uid && (m.at?.toMillis() ?? 0) > seenBefore)?.id : undefined

  return (
    <div className="chat" ref={screen}>
      <header>
        <a className="chat-back" href="#/messages" aria-label="חזרה">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12h15M13 6l6 6-6 6" />
          </svg>
        </a>
        <div>
          <h1>{title}</h1>
          <small>{note}</small>
        </div>
      </header>
      <Wallpaper />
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
                <Bubble message={m} place={place} teacher={teacher} first={newDay || before.uid !== m.uid} />
              </div>
            )
          })}
        </div>
      </div>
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
          polls={teacher && !uid}
          studentName={teacher ? (student?.name ?? '') : session.profile.name}
          ready={!uid || !teacher || student !== null}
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

/** מסמן שהצ'אט נקרא: בפתיחה, וביציאה אם הגיעו בינתיים עוד הודעות. לא על כל הודעה, כדי לחסוך כתיבות. */
function useSeen(place: ChatPlace, messages: Message[] | null) {
  const { user } = useSession()
  const last = messages?.findLast((m) => m.uid !== user.uid)?.at?.toMillis() ?? 0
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
  }
  const loaded = messages !== null
  useEffect(() => {
    if (loaded) mark()
  }, [loaded])
  useEffect(() => {
    const hidden = () => document.hidden && mark()
    document.addEventListener('visibilitychange', hidden)
    return () => {
      document.removeEventListener('visibilitychange', hidden)
      mark()
    }
  }, [])
}

/** מתאים את הגובה למקום שנשאר מעל המקלדת של הטלפון */
function useKeyboardFit() {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const place = () => {
      // בהגדלה בשתי אצבעות החלון קטן, אבל זו לא מקלדת
      if (view.scale > 1.01) return
      ref.current?.style.setProperty('--view-height', `${view.height}px`)
      ref.current?.style.setProperty('--view-top', `${view.offsetTop}px`)
    }
    place()
    view.addEventListener('resize', place)
    view.addEventListener('scroll', place)
    return () => {
      view.removeEventListener('resize', place)
      view.removeEventListener('scroll', place)
    }
  }, [])
  return ref
}
