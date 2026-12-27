import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { firstEmoji, QUICK } from './emoji'
import { summarize, type Reactions } from './reactions'
import { Sheet } from './Sheet'

/** השורה שצפה מעל הודעה מסומנת */
export function ReactionBar({ mine, onPick }: { mine: string | undefined; onPick: (emoji: string) => void }) {
  const bar = useRef<HTMLDivElement>(null)
  const [below, setBelow] = useState(false)
  const [all, setAll] = useState(false)
  // בהודעה שבראש המסך אין מקום מעליה
  useLayoutEffect(() => {
    const top = bar.current?.parentElement?.getBoundingClientRect().top ?? 0
    const roof = bar.current?.closest('.chat-scroll')?.getBoundingClientRect().top ?? 0
    setBelow(top - roof < 62)
  }, [])
  const button = (emoji: string) => (
    <button key={emoji} type="button" aria-label={`תגובה ${emoji}`} aria-pressed={mine === emoji} onClick={() => onPick(emoji)}>
      {emoji}
    </button>
  )
  return (
    // ההחלקה והסימון של ההודעה לא נוגעים בלחיצות כאן
    <div className="reaction-bar" ref={bar} data-below={below || undefined} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
      <div role="toolbar" aria-label="תגובה באימוג'י">
        {QUICK.map(button)}
        {mine && !QUICK.includes(mine) && button(mine)}
        <button type="button" className="reaction-more" aria-label="כל אימוג'י, מהמקלדת" onClick={() => setAll(true)}>
          +
        </button>
      </div>
      {all && (
        <Sheet title="תגובה באימוג'י" onClose={() => setAll(false)}>
          <AnyEmoji onPick={onPick} />
        </Sheet>
      )}
    </div>
  )
}

/** כל אימוג'י שיש במקלדת של המכשיר. אתר לא יכול לפתוח אותה ישר על האימוג'ים, ולכן עוברים אליהם בה */
function AnyEmoji({ onPick }: { onPick: (emoji: string) => void }) {
  const [wrong, setWrong] = useState(false)
  return (
    <label className="emoji-any">
      עוברים במקלדת לאימוג'ים ובוחרים אחד
      <input
        data-focus
        autoComplete="off"
        aria-label="אימוג'י"
        value=""
        onChange={(e) => {
          const emoji = firstEmoji(e.target.value)
          if (emoji) onPick(emoji)
          setWrong(!emoji && e.target.value !== '')
        }}
      />
      {wrong && <small role="alert">כאן אפשר להכניס רק אימוג'י</small>}
    </label>
  )
}

/** התגובות שמתחת להודעה. לחיצה מראה מי הגיב, ומאפשרת להסיר את שלי */
export function ReactionChip({ reactions, me, onRemove }: { reactions: Reactions | undefined; me: string; onRemove: ((emoji: string) => void) | null }) {
  const [open, setOpen] = useState(false)
  const { emojis, total } = summarize(reactions)
  // כשכולן הוסרו, החלון לא נשאר פתוח לקראת התגובה הבאה
  useEffect(() => {
    if (total === 0) setOpen(false)
  }, [total])
  if (total === 0) return null
  return (
    <>
      <button type="button" className="reaction-chip" data-mine={(reactions && me in reactions) || undefined} aria-label={`${total} תגובות, מי הגיב`} onClick={() => setOpen(true)}>
        {emojis.slice(0, 3).join('')}
        {total > 1 && <b>{total}</b>}
      </button>
      {open && (
        <Sheet title="מי הגיב" onClose={() => setOpen(false)}>
          <ul className="who">
            {Object.entries(reactions!).map(([uid, r]) => (
              <li key={uid}>
                {uid === me && onRemove ? (
                  <button type="button" onClick={() => (onRemove(r.emoji), setOpen(false))}>
                    <span>
                      את/ה<small>לחיצה להסרה</small>
                    </span>
                    <span>{r.emoji}</span>
                  </button>
                ) : (
                  <div>
                    <span>{uid === me ? 'את/ה' : r.name}</span>
                    <span>{r.emoji}</span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </>
  )
}
