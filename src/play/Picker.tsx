import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Scientists } from './Scientists'
import './play.css'

export interface Option<V extends string> {
  value: V
  name: string
  /** כותרת לקבוצה של אפשרויות */
  group?: string
}

/** בחירה מתוך רשימה, בעיצוב של האתר במקום החלון של הדפדפן. */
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
  const chosen = options.find((o) => o.value === value)
  return (
    <div className="picker">
      <span id={`${id}-label`} className={bare ? 'sr' : 'picker-label'}>
        {label}
      </span>
      <button type="button" className="picker-button" id={`${id}-value`} aria-haspopup="dialog" aria-labelledby={`${id}-label ${id}-value`} onClick={() => setOpen(true)}>
        <span dir={dir}>{chosen?.name ?? 'בחירה…'}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <Sheet
          title={label}
          value={value}
          options={options}
          dir={dir}
          onPick={(picked) => onChange(picked)}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  )
}

function Sheet<V extends string>(props: {
  title: ReactNode
  value: V | ''
  options: Option<V>[]
  dir?: 'ltr'
  onPick: (value: V) => void
  onClose: () => void
}) {
  const { title, value, options, dir, onPick, onClose } = props
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  const groups = [...new Set(options.map((o) => o.group))]
  const close = () => dialog.current?.close()
  return (
    // לחיצה על הרקע החשוך סוגרת
    <dialog ref={dialog} className="sheet" onClose={onClose} onClick={(e) => e.target === dialog.current && close()}>
      <div>
        <Scientists />
        <div className="sheet-body">
          <h2>{title}</h2>
          {groups.map((group) => (
            <div key={group ?? ''} role="group" aria-label={group}>
              {group && <h3>{group}</h3>}
              {options
                .filter((o) => o.group === group)
                .map((o) => (
                  <button
                    type="button"
                    key={o.value}
                    className="choice"
                    aria-pressed={o.value === value}
                    autoFocus={o.value === value}
                    onClick={() => {
                      onPick(o.value)
                      close()
                    }}
                  >
                    <span dir={dir}>{o.name}</span>
                  </button>
                ))}
            </div>
          ))}
          <button type="button" className="button quiet" onClick={close}>
            ביטול
          </button>
        </div>
      </div>
    </dialog>
  )
}
