import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useSession } from '../account/session'
import { useKeyboardFit } from '../chat/useKeyboardFit'
import '../chat/chat.css'
import { Wallpaper } from '../chat/Wallpaper'
import { withLinks } from '../chat/text'
import { loadPeople } from '../admin/data'
import { markSiteSeen } from '../chat/unread'
import { formatNumber } from '../questions/engine'
import { errorText } from '../shared/errors'
import type { Inquiry } from '../shared/types'
import { markSeen, sendInquiry, sendPersonal, sendReply, setStatus, useReplies } from './inquiries'
import { people, timeline, type SiteMessage } from './timeline'
import { BackButton } from '../shared/PageHead'

/**
 * השיחה על האתר, כמו כל צ'אט. uid: מי שפנה. inquiries: הפניות שלו, מהחדשה לישנה.
 * admin: צוות האתר מסתכל ועונה.
 */
export function SiteChat({ uid, inquiries, admin }: { uid: string; inquiries: Inquiry[] | null; admin: boolean }) {
  const session = useSession()
  /** מנהל האתר במצב תלמיד. מנהל לא יכול לפנות למנהלים */
  const preview = !admin && session.actualRole !== null
  const replies = useReplies((inquiries ?? []).map((i) => i.id))
  const screen = useKeyboardFit()
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  /** מי שעוד לא כתב ולא קיבל, ורק מנהל צריך לטעון אותו */
  const [fresh, setFresh] = useState<{ uid: string; name: string; classId: string | null } | null>(null)
  const empty = inquiries?.length === 0
  useEffect(() => {
    if (!admin || !empty) return
    loadPeople(session.role!).then(
      (all) => setFresh(all.find((p) => p.uid === uid) ?? null),
      (e) => setError(errorText(e)),
    )
  }, [admin, empty, uid])

  const unseen = admin ? '' : (inquiries ?? []).filter((i) => !i.ownerSeen).map((i) => i.id).join()
  useEffect(() => {
    if (unseen) for (const id of unseen.split(',')) markSeen(id).catch(console.error)
  }, [unseen])

  // אצל מנהל: פתיחת השיחה היא צפייה, גם בלי לענות
  const unread = admin && people(inquiries ?? [], session.profile.chatSeen).some((p) => p.unread)
  useEffect(() => {
    if (unread) markSiteSeen(session.user.uid, uid).catch(console.error)
  }, [unread, uid])

  const messages = timeline(inquiries ?? [], replies)
  const name = admin ? (inquiries?.[0]?.name ?? fresh?.name ?? '') : 'צוות האתר'
  const ready = inquiries !== null && (!admin || !empty || fresh !== null)

  async function write(written: string) {
    if (admin) {
      const [latest, ...older] = inquiries!
      if (!latest) return sendPersonal(session, fresh!, written)
      await sendReply(session, latest, written, true)
      // תשובה אחת עונה על כל מה שחיכה
      await Promise.all(older.filter((i) => i.status !== 'answered').map((i) => setStatus(i.id, 'answered')))
      return
    }
    // רק פנייה מהכיתה הנוכחית, כדי שמנהל הכיתה של עכשיו יראה את ההודעה
    const open = inquiries!.find((i) => i.classId === session.profile.classId)
    if (open) return sendReply(session, open, written, false)
    return sendInquiry(session, { type: 'idea', text: written, question: null })
  }

  function submit(event?: FormEvent) {
    event?.preventDefault()
    const written = text
    if (!ready || !written.trim()) return
    setText('')
    setError(null)
    write(written).catch((e: unknown) => {
      setError(`ההודעה לא נשלחה. ${errorText(e) ?? ''}`)
      setText((now) => now || written)
    })
  }

  function key(e: KeyboardEvent) {
    // כמו בצ'אט: במחשב Enter שולח, ובטלפון יורד שורה
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia('(pointer: fine)').matches) return
    e.preventDefault()
    submit()
  }

  return (
    <div className="chat" ref={screen}>
      <header>
        <BackButton to={admin ? 'messages/site' : 'me/settings'} came />
        <div>
          <h1>{name}</h1>
          <small>{admin ? 'על האתר' : 'תקלה, טעות בשאלה או רעיון'}</small>
        </div>
      </header>
      <Wallpaper />
      <div className="chat-scroll">
        <div className="chat-list">
          {inquiries && messages.length === 0 && (
            <p className="chat-day">{admin ? 'עוד אין הודעות.' : 'מצאתם טעות או תקלה, או שיש לכם רעיון? כותבים כאן.'}</p>
          )}
          {messages.map((m, i) => (
            <Line key={m.id} message={m} before={messages[i - 1]} mine={m.fromAdmin === admin} admin={admin} />
          ))}
        </div>
      </div>
      {preview ? (
        <p className="chat-closed">זה מצב תלמיד. פנייה מכאן הייתה מגיעה אליך, ולכן אי אפשר לשלוח.</p>
      ) : (
        <div className="composer">
          {error && (
            <p className="feedback wrong" role="alert">
              {error}
            </p>
          )}
          <form onSubmit={submit}>
            <div className="composer-field">
              <textarea rows={1} maxLength={2000} dir="auto" aria-label="הודעה" placeholder="הודעה" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={key} />
            </div>
            <button className="composer-main" aria-label="שליחה" disabled={!ready || !text.trim()}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20 4L3 11l7 3 3 7zM20 4L10 14" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

const day = (m: SiteMessage) => m.at?.toDate().toLocaleDateString('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }) ?? ''

function Line({ message: m, before, mine, admin }: { message: SiteMessage; before?: SiteMessage; mine: boolean; admin: boolean }) {
  const newDay = !before || (m.at !== null && day(before) !== day(m))
  const first = newDay || before.uid !== m.uid
  const q = m.question
  return (
    <div className="chat-line">
      {newDay && m.at && <p className="chat-day">{day(m)}</p>}
      <div className="msg" data-mine={mine || undefined} data-first={first || undefined}>
        <div className="msg-box">
          {!mine && first && <strong className="msg-name">{m.name}</strong>}
          {q && (
            <div className="msg-question">
              <strong>השאלה שצורפה</strong>
              <p dir="auto">{q.text}</p>
              <p>
                התשובה במערכת: {formatNumber(q.expected)}. התשובה שנכתבה: {q.given === null ? 'לא נכתבה' : formatNumber(q.given)}.
              </p>
              {admin && (
                <small dir="ltr">
                  {q.templateId} #{q.seed}
                </small>
              )}
            </div>
          )}
          <p dir="auto">{withLinks(m.text)}</p>
          {admin && m.device && <small dir="ltr">{m.device}</small>}
          <small className="msg-time">{m.at?.toDate().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }) ?? 'עכשיו'}</small>
        </div>
      </div>
    </div>
  )
}
