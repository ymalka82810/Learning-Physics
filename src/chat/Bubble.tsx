import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { useSession } from '../account/session'
import { helpTitle } from '../help/help'
import { go } from '../shared/router'
import { emojiOnly } from './emoji'
import { chatRoute, filePath, isMine, messagePath, previewText, useQuoted, type ChatPlace, type Message } from './chat'
import { useFile, useNear } from './files'
import { mentionsMe, splitMentions } from './mentions'
import { fromEarlierTeacher } from './handover'
import { Poll } from './Poll'
import { ReactionBar, ReactionChip } from './Reactions'
import { withLinks } from './text'
import { useSwipe } from './useSwipe'
import { Voice } from './Voice'

/** צבע קבוע לשם של כל אחד, כמו בקבוצה */
const COLORS = 6
const colorOf = (uid: string) => [...uid].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 997, 7) % COLORS

/** הודעה אחת. לחיצה מסמנת אותה ופותחת את הפעולות בראש המסך, והחלקה לצד מגיבה עליה. */
export function Bubble(props: {
  message: Message
  place: ChatPlace
  teacher: boolean
  first: boolean
  selected: boolean
  /** ההודעה שהגיבו עליה, אם היא כבר נטענה */
  quoted: Message | undefined
  canReply: boolean
  onSelect: () => void
  onReply: () => void
  /** null כשאי אפשר להגיב */
  onReact: ((emoji: string) => void) | null
  /** בשיחה פרטית: האם ההודעה שלי כבר הגיעה או נקראה */
  tick: 'got' | 'read' | undefined
}) {
  const { message: m, place, teacher, first, selected, quoted, canReply, onSelect, onReply, onReact, tick } = props
  const { user } = useSession()
  const mine = isMine(m, user.uid, teacher)
  const reacted = m.reactions?.[user.uid]?.emoji
  const reactions = Object.keys(m.reactions ?? {}).length
  // אימוג'י בלבד מוצג בגדול, כמו בוואטסאפ
  const big = m.kind === 'text' && !m.reply ? emojiOnly(m.text) : 0
  const swipe = useSwipe(canReply, onReply)

  function select(e: MouseEvent | KeyboardEvent) {
    // לחיצה על כפתור או קישור בתוך ההודעה, או סימון טקסט, הם לא סימון של ההודעה
    if ((e.target as Element).closest('button, a, input, dialog') || window.getSelection()?.toString()) return
    e.preventDefault()
    onSelect()
  }

  return (
    <div className="msg" data-reacted={reactions > 0 || undefined} data-mine={mine || undefined} data-first={first || undefined} data-selected={selected || undefined} data-swipe={swipe.on || undefined} data-ready={swipe.ready || undefined} {...swipe.handlers}>
      {swipe.on && <ReplyApple />}
      <div
        className="msg-box"
        id={`msg-${m.id}`}
        data-kind={m.kind}
        data-emoji={big || undefined}
        data-tagged={(!mine && !place.uid && mentionsMe(m.mentions, user.uid, teacher)) || undefined}
        tabIndex={0}
        aria-description={selected ? 'מסומנת' : 'Enter פותח פעולות'}
        onClick={select}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && select(e)}
      >
        {!mine && first && !place.uid && (
          <strong className="msg-name" data-color={colorOf(m.uid)}>
            {m.name}
            {m.fromAdmin && <span className="msg-role">מורה</span>}
          </strong>
        )}
        {/* בשיחה פרטית יכולים לענות כמה מנהלים, ולכן התלמיד רואה מי */}
        {!mine && first && place.uid && m.fromAdmin && <strong className="msg-name">{m.name}</strong>}
        {m.reply && <Quote path={messagePath(place, m.reply)} known={quoted} hideFrom={teacher && place.uid ? user.uid : undefined} />}
        {m.kind === 'image' && <Picture path={filePath(place, m.id)} size={m.size} from={m.name} />}
        {m.kind === 'voice' && <Voice path={filePath(place, m.id)} seconds={m.seconds} />}
        {/* כפתור ולא קישור, כדי שלא תהיה כתובת להעתיק למקום אחר */}
        {m.kind === 'question' && (
          <button type="button" className="msg-help" onClick={() => go(`${chatRoute(place)}/question/${m.id}`)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9.2 9.2a2.9 2.9 0 1 1 4 2.7c-.8.4-1.2.9-1.2 1.9M12 17v.1M12 3a9 9 0 1 0 .1 0" />
            </svg>
            <span>
              <strong>{helpTitle(m.question)}</strong>
              <small>לפתיחת השאלה</small>
            </span>
          </button>
        )}
        {m.kind === 'poll' ? <Poll message={m} path={messagePath(place, m.id)} teacher={teacher} /> : m.text && (
          <p dir="auto">
            {splitMentions(m.text, m.mentions).map((part, i) =>
              part.mention ? (
                <bdi key={i} className="msg-tag">
                  {part.text}
                </bdi>
              ) : (
                <Fragment key={i}>{withLinks(part.text)}</Fragment>
              ),
            )}
          </p>
        )}
        <small className="msg-time">
          {m.edited && <span>נערכה</span>}
          {m.at?.toDate().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
          {mine && (
            <svg viewBox="0 0 16 12" role="img" data-tick={tick} aria-label={m.pending ? 'נשלחת' : tick === 'read' ? 'נקראה' : tick === 'got' ? 'נמסרה' : 'נשלחה'}>
              <path d={m.pending ? 'M8 1a5 5 0 1 0 .1 0M8 3v3l2 1' : tick ? 'M1 6l3.5 3.5L11 2.5M7.5 8.5l1 1L15 2.5' : 'M3 6l3.5 3.5L13 2.5'} />
            </svg>
          )}
        </small>
        {selected && onReact && <ReactionBar mine={reacted} onPick={onReact} />}
      </div>
      <ReactionChip reactions={m.reactions} me={user.uid} onRemove={onReact} />
    </div>
  )
}

/** מה שהגיבו עליו. לחיצה קופצת אליו, אם הוא על המסך. */
function Quote({ path, known, hideFrom }: { path: string; known: Message | undefined; hideFrom: string | undefined }) {
  const found = useQuoted(path, known)
  // ציטוט לא מחזיר למסך הודעה של מורה קודם, ונראה כמו הודעה שנמחקה
  const m = found && hideFrom && fromEarlierTeacher(found, hideFrom) ? null : found
  function jump() {
    const box = document.getElementById(`msg-${m!.id}`)
    box?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    box?.focus({ preventScroll: true })
  }
  return (
    <button type="button" className="msg-quote" disabled={!known} onClick={jump}>
      {m && <strong>{m.name}</strong>}
      <span dir="auto">{m ? previewText(m) : m === null ? 'ההודעה נמחקה' : '…'}</span>
    </button>
  )
}

/** יוצא מהצד של ההודעה בזמן ההחלקה: תפוח שגדל ומסתובב, וכשמשכו מספיק הוא נהיה גרעין של אטום */
function ReplyApple() {
  return (
    <svg className="msg-apple" viewBox="0 0 48 48" aria-hidden="true">
      <g className="orbits">
        <ellipse cx="24" cy="24" rx="22" ry="8" transform="rotate(28 24 24)" />
        <ellipse cx="24" cy="24" rx="22" ry="8" transform="rotate(-28 24 24)" />
        <circle cx="43.4" cy="34.3" r="2.6" />
        <circle cx="4.6" cy="34.3" r="2.6" />
      </g>
      <g className="fruit">
        <path className="skin" d="M24 17c-7-5-13 0-12 7 1 6 6 11 12 8 6 3 11-2 12-8 1-7-5-12-12-7z" />
        <path d="M24 17c0-4 2-6 5-7" />
      </g>
    </svg>
  )
}

function Picture({ path, size: [width, height], from }: { path: string; size: [number, number]; from: string }) {
  const [box, near] = useNear<HTMLButtonElement>()
  const { url, failed } = useFile(path, near)
  const [big, setBig] = useState(false)
  // צילום מסך ארוך מוצג חתוך, ונפתח במלואו בלחיצה
  const ratio = Math.max(width / height, 0.7)
  return (
    <>
      <button ref={box} type="button" className="msg-picture" style={{ aspectRatio: ratio }} disabled={!url} onClick={() => setBig(true)} aria-label={`תמונה מאת ${from}, פתיחה`}>
        {url && <img src={url} alt="" />}
        {!url && <span>{failed ? 'התמונה לא נטענה' : 'התמונה בדרך…'}</span>}
      </button>
      {big && url && <Viewer url={url} onClose={() => setBig(false)} />}
    </>
  )
}

function Viewer({ url, onClose }: { url: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  return (
    <dialog ref={dialog} className="viewer" aria-label="תמונה" onClose={onClose} onClick={() => dialog.current?.close()}>
      <img src={url} alt="" />
      <button type="button" className="button small">
        סגירה
      </button>
    </dialog>
  )
}
