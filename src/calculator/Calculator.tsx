import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Formula } from '../questions/Formula'
import { asTerm, erase, forAnswer, insert, shownResult, solve, startsNew, type Line } from './line'
import './calculator.css'

/** התוצאה הקודמת. נשמרת בין שאלות וסעיפים, עד שסוגרים את האתר */
let previous: number | null = null

const KEYS = ['(', ')', '²', '√', '⌫', '7', '8', '9', '÷', 'C', '4', '5', '6', '×', 'π', '1', '2', '3', '-', 'עוד', '0', '.', 'קודמת', '+', '=']
const MORE = ['sin ', 'cos ', 'tan ']
const NAMES: Record<string, string> = { '.': 'נקודה עשרונית', '-': 'מינוס', '÷': 'חלקי', '×': 'כפול', '+': 'ועוד', '√': 'שורש', '²': 'בריבוע', '(': 'פתיחת סוגריים', ')': 'סגירת סוגריים', '⌫': 'מחיקה', C: 'ניקוי', π: 'פאי', '=': 'שווה', קודמת: 'התוצאה הקודמת', עוד: 'פונקציות טריגונומטריות' }

/** מחשבון שנפתח מתחתית המסך, בתוך תרגיל. בלי onCopy אין שדה להעתיק אליו */
export function Calculator({ onCopy, onClose }: { onCopy?: (text: string) => void; onClose: () => void }) {
  const [line, setLine] = useState<Line>({ text: '', at: 0 })
  const [more, setMore] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  /** בשורה עומדת תוצאה אחרי =, כך שמספר חדש מתחיל תרגיל חדש במקום להידבק אליה */
  const [finished, setFinished] = useState<string | null>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const sum = solve(line.text)

  useLayoutEffect(() => {
    input.current?.setSelectionRange(line.at, line.at)
  }, [line])

  useEffect(() => {
    input.current?.focus({ preventScroll: true })
    // נגיעה בשדה אחר או במחשבון אחר סוגרת, כדי שלא יהיו שתי מקלדות. בלחיצה ולא בקבלת הסמן:
    // סגירה מוקדמת מזיזה את השדה לפני שהאצבע עלתה, והלחיצה הולכת לאיבוד
    const elsewhere = (e: MouseEvent) => {
      const target = e.target as Element
      if (!sheet.current?.contains(target) && target.closest('input, textarea, .calc-open')) close.current()
    }
    document.addEventListener('click', elsewhere, true)
    // כפתור החזרה של הטלפון סוגר את המחשבון ולא יוצא מהשאלה, בדפדפנים שתומכים בזה
    const watcher = 'CloseWatcher' in window ? new CloseWatcher() : null
    if (watcher) watcher.onclose = () => close.current()
    return () => {
      document.removeEventListener('click', elsewhere, true)
      watcher?.destroy()
    }
  }, [])

  const keep = () => {
    if (sum) previous = sum.value
  }

  /** איפה הסמן עכשיו, גם אם הזיזו אותו בנגיעה */
  const here = (): Line => ({ text: line.text, at: input.current?.selectionStart ?? line.at })

  function press(key: string) {
    if (key === '⌫') return setLine(erase(here()))
    if (key === 'עוד') return setMore(!more)
    if (key === 'C') {
      keep()
      return setLine({ text: '', at: 0 })
    }
    if (key === '=') {
      if (!sum) return
      keep()
      const text = asTerm(sum.value)
      setFinished(text)
      return setLine({ text, at: text.length })
    }
    if (key === 'קודמת' && previous === null) return
    const at = here()
    const fresh = line.text === finished && at.at === line.text.length && startsNew(key)
    setFinished(null)
    setLine(insert(fresh ? { text: '', at: 0 } : at, key === 'קודמת' ? asTerm(previous!) : key))
  }

  return (
    // הלחיצה לא לוקחת את הסמן משורת התרגיל
    <div ref={sheet} className="keypad calculator" data-open onMouseDown={(e) => e.target !== input.current && e.preventDefault()}>
      <div className="key-board">
        <button type="button" className="hide" aria-label="סגירת המחשבון" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 9l7 7 7-7" />
          </svg>
        </button>
        <div className="calc-screen" dir="ltr">
          <input
            ref={input}
            className="calc-line"
            aria-label="התרגיל"
            inputMode="none"
            autoComplete="off"
            maxLength={200}
            value={line.text}
            onChange={(e) => setLine({ text: e.target.value, at: e.target.selectionStart ?? e.target.value.length })}
            onSelect={(e) => {
              const at = e.currentTarget.selectionStart ?? line.at
              if (at !== line.at) setLine({ ...line, at })
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              // Enter לא שולח את התשובה של השאלה שמסביב
              if (e.key === 'Enter') {
                e.preventDefault()
                press('=')
              }
            }}
          />
          <div className="calc-result" aria-live="polite">
            {sum?.exercise ? (
              <span className="math">
                <Formula math={`${sum.math} = ${shownResult(sum.value)}`} />
              </span>
            ) : (
              <span className="muted" dir="rtl">
                {line.text && !sum ? 'התרגיל עוד לא שלם' : 'כאן יופיעו התרגיל והתוצאה'}
              </span>
            )}
          </div>
        </div>
        {more && (
          <div className="keys calc-more" dir="ltr">
            {MORE.map((key) => (
              <button type="button" key={key} onClick={() => press(key)}>
                {key.trim()}
              </button>
            ))}
          </div>
        )}
        <div className="keys" dir="ltr" data-calculator>
          {KEYS.map((key) => (
            <button type="button" key={key} data-key={key} aria-label={NAMES[key]} aria-expanded={key === 'עוד' ? more : undefined} onClick={() => press(key)}>
              {key === '-' ? '−' : key === '²' ? 'x²' : key}
            </button>
          ))}
          {onCopy && (
            <button
              type="button"
              className="send"
              disabled={!sum}
              onClick={() => {
                keep()
                onCopy(forAnswer(sum!.value))
                onClose()
              }}
            >
              להעתיק לתשובה
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
