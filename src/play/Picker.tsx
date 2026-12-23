import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { placeMenu, type Place } from './place'
import './play.css'

export interface Option<V extends string> {
  value: V
  name: string
  /** כותרת לקבוצה של אפשרויות */
  group?: string
}

/** בחירה מתוך רשימה שנפתחת ליד הכפתור, למטה או למעלה לפי המקום הפנוי. */
export function Picker<V extends string>(props: {
  label: ReactNode
  value: V | ''
  options: Option<V>[]
  onChange: (value: V) => void
  /** מסתיר את הכותרת מעל הכפתור, כשהיא כבר כתובה לידו */
  bare?: boolean
  dir?: 'ltr'
}) {
  const { label, value, options, onChange, bare, dir } = props
  const [open, setOpen] = useState(false)
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const chosen = options.find((o) => o.value === value)

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  function close() {
    setOpen(false)
    button.current?.focus({ preventScroll: true })
  }

  return (
    <div className="picker">
      <span id={`${id}-label`} className={bare ? 'sr' : 'picker-label'}>
        {label}
      </span>
      <div className="picker-box" ref={box}>
        <button
          ref={button}
          type="button"
          className="picker-button"
          id={`${id}-value`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={`${id}-label ${id}-value`}
          onClick={() => setOpen(!open)}
        >
          <span dir={dir}>{chosen?.name ?? 'בחירה…'}</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        {open && (
          <Menu
            labelledBy={`${id}-label`}
            value={value}
            options={options}
            dir={dir}
            onPick={(picked) => {
              onChange(picked)
              close()
            }}
            onClose={close}
            onLeave={() => setOpen(false)}
          />
        )}
      </div>
    </div>
  )
}

function Menu<V extends string>(props: {
  labelledBy: string
  value: V | ''
  options: Option<V>[]
  dir?: 'ltr'
  onPick: (value: V) => void
  onClose: () => void
  /** המיקוד עבר הלאה, ולא מחזירים אותו לכפתור */
  onLeave: () => void
}) {
  const { labelledBy, value, options, dir, onPick, onClose, onLeave } = props
  const menu = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<Place | null>(null)
  const items = () => [...menu.current!.querySelectorAll<HTMLElement>('[role=option]')]

  useLayoutEffect(() => {
    const el = menu.current!
    const field = el.parentElement!.getBoundingClientRect()
    // הסרגל התחתון והרצועה של המיקוד מכסים את הקצוות של המסך
    const bottom = document.querySelector('nav')?.getBoundingClientRect().top ?? window.innerHeight
    const top = document.querySelector('.focus-strip')?.getBoundingClientRect().bottom ?? 0
    setPlace(placeMenu(field, el.scrollHeight + 4, { top, bottom, width: document.documentElement.clientWidth }))
  }, [])

  // אחרי שהמקום נקבע, כדי שהמיקוד לא יגלול את הדף
  useEffect(() => {
    if (!place) return
    const el = menu.current!
    const start = el.querySelector<HTMLElement>('[aria-selected=true]') ?? items()[0]
    if (!start) return
    start.focus({ preventScroll: true })
    el.scrollTop = start.offsetTop - (el.clientHeight - start.offsetHeight) / 2
  }, [place])

  function onKey(e: KeyboardEvent) {
    const all = items()
    const at = all.indexOf(document.activeElement as HTMLElement)
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[e.key]
    if (to !== undefined) all[Math.max(0, Math.min(all.length - 1, to))]?.focus()
    else if (e.key === 'Escape') onClose()
    else if (e.key === 'Enter' || e.key === ' ') all[at]?.click()
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <div
      ref={menu}
      className="picker-menu"
      role="listbox"
      aria-labelledby={labelledBy}
      data-up={place?.up}
      data-side={place?.side ?? 'right'}
      style={{ maxHeight: place?.height }}
      onKeyDown={onKey}
      onBlur={(e) => e.relatedTarget && !menu.current?.parentElement?.contains(e.relatedTarget) && onLeave()}
    >
      {options.map((o, i) => (
        <div key={o.value} role="presentation">
          {o.group && o.group !== options[i - 1]?.group && <div className="picker-group" role="presentation">{o.group}</div>}
          <div role="option" className="choice" tabIndex={-1} aria-selected={o.value === value} onClick={() => onPick(o.value)}>
            <span dir={dir}>{o.name}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
