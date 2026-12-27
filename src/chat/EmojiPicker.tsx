import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { searchEmojis, sectionHeight, toEntries, type Group } from './emoji'

const RECENT = 'emoji-recent'
const MOST_RECENT = 24

function recent(): string[] {
  try {
    const found: unknown = JSON.parse(localStorage.getItem(RECENT) ?? '[]')
    return Array.isArray(found) ? found.filter((e): e is string => typeof e === 'string') : []
  } catch {
    return []
  }
}

/** בחירת אימוג'י, כמו בוואטסאפ: חלון בתחתית המסך, קטגוריות, אחרונים וחיפוש */
export function EmojiPicker({ mine, onPick, onClose }: { mine: string | undefined; onPick: (emoji: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  // הרשימה גדולה, ולכן נטענת רק כשפותחים
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [used] = useState(recent)
  const [at, setAt] = useState(0)
  const [query, setQuery] = useState<string | null>(null)
  useEffect(() => {
    dialog.current?.showModal()
    let active = true
    import('./emojiData').then(
      ({ GROUPS }) => active && setGroups(GROUPS.map((g) => ({ ...g, list: toEntries(g.list) }))),
      console.error,
    )
    return () => {
      active = false
    }
  }, [])

  const sections = groups && [
    ...(used.length > 0 ? [{ icon: '🕘', title: 'אחרונים', list: used.map((emoji) => ({ emoji, words: '' })) }] : []),
    ...groups,
  ]
  const found = groups && query?.trim() ? searchEmojis(groups, query) : null

  function choose(e: MouseEvent) {
    const emoji = (e.target as Element).closest('button')?.dataset.emoji
    if (!emoji) return
    localStorage.setItem(RECENT, JSON.stringify([emoji, ...recent().filter((other) => other !== emoji)].slice(0, MOST_RECENT)))
    onPick(emoji)
  }
  const grid = (list: { emoji: string }[]) => (
    <div className="emoji-grid">
      {list.map(({ emoji }) => (
        <button key={emoji} type="button" data-emoji={emoji} aria-pressed={mine === emoji}>
          {emoji}
        </button>
      ))}
    </div>
  )
  const jump = (i: number) => {
    setQuery(null)
    setAt(i)
    // אחרי חיפוש הקטגוריות חוזרות למסך רק בציור הבא
    requestAnimationFrame(() => {
      const box = scroll.current
      const section = box?.querySelectorAll('section')[i]
      if (box && section) box.scrollTop += section.getBoundingClientRect().top - box.getBoundingClientRect().top
    })
  }
  // הקטגוריה שבראש הגלילה מסומנת למטה
  const track = () => {
    const box = scroll.current!
    const top = box.getBoundingClientRect().top + 24
    const all = [...box.querySelectorAll('section')]
    setAt(Math.max(0, all.findLastIndex((s) => s.getBoundingClientRect().top <= top)))
  }

  return (
    <dialog ref={dialog} className="emoji-sheet" aria-label="בחירת אימוג'י" onClose={onClose} onClick={(e) => (e.stopPropagation(), e.target === e.currentTarget && dialog.current?.close())}>
      {/* לחיצה לא לוקחת את הסמן מהחיפוש: אחרת החלון זז (app.css) בין הנגיעה ללחיצה, והיא נופלת מחוץ לו */}
      <div className="emoji-panel" onMouseDown={(e) => (e.target as Element).closest('input') || e.preventDefault()}>
        <div className="emoji-top">
          {query === null ? <span /> : <input autoFocus type="search" aria-label="חיפוש אימוג'י" placeholder="חיפוש" value={query} onChange={(e) => setQuery(e.target.value)} />}
          <button type="button" aria-label="חיפוש" aria-expanded={query !== null} onClick={() => setQuery(query === null ? '' : null)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M10.5 4a6.5 6.5 0 1 0 .1 0M15.5 15.5L20 20" />
            </svg>
          </button>
        </div>
        <div className="emoji-scroll" ref={scroll} onScroll={found ? undefined : track} onClick={choose}>
          {!sections && <p>רגע…</p>}
          {found ? (
            <>
              {found.length === 0 && <p>לא נמצא אימוג'י כזה</p>}
              {grid(found)}
            </>
          ) : (
            sections?.map((g) => (
              <section key={g.title} style={{ containIntrinsicSize: `auto ${sectionHeight(g.list.length)}px` }}>
                <h3>{g.title}</h3>
                {grid(g.list)}
              </section>
            ))
          )}
        </div>
        {/* לא nav: בצ'אט הוא מוסתר */}
        <div className="emoji-tabs" role="toolbar" aria-label="קטגוריות">
          {sections?.map((g, i) => (
            <button key={g.title} type="button" aria-label={g.title} title={g.title} aria-current={!found && at === i} onClick={() => jump(i)}>
              {g.icon}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  )
}
