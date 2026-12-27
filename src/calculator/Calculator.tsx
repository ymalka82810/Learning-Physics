import { useEffect, useRef, useState } from 'react'
import { calculate } from '../tasks/calc'
import { EMPTY, insert, isNumber, linear, type State } from './editor'
import { asFraction } from './fraction'
import { KEYS, TYPED, type Key } from './keys'
import { forAnswer, shownResult, typed } from './line'
import { Screen, Label } from './Screen'
import './calculator.css'

/** התוצאה הקודמת. נשמרת בין שאלות וסעיפים, עד שסוגרים את האתר */
let previous = 0

/** מחשבון שנפתח מתחתית המסך, בתוך תרגיל. בלי onCopy אין שדה להעתיק אליו */
export function Calculator({ onCopy, onClose }: { onCopy?: (text: string) => void; onClose: () => void }) {
  const [state, setState] = useState<State>(EMPTY)
  const [shift, setShift] = useState(false)
  /** אחרי =, כך שמה שמקלידים מתחיל תרגיל חדש */
  const [finished, setFinished] = useState(false)
  const [asParts, setAsParts] = useState(false)
  /** ‏Ans בתרגיל הזה. מתעדכן רק כשמתחילים תרגיל חדש, כדי ש־= לא ישנה את מה שכבר על המסך */
  const [ans, setAns] = useState(previous)
  const screen = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  const sum = calculate(linear(state.row, typed(ans)))
  const parts = sum && asParts ? asFraction(sum.value) : null

  useEffect(() => {
    screen.current?.focus({ preventScroll: true })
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

  // תרגיל ארוך נגלל כך שהסמן נשאר על המסך
  useEffect(() => {
    screen.current?.querySelector('.calc-caret')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [state])

  const keep = () => {
    if (sum) previous = sum.value
  }

  function press(key: Key) {
    if (key.name === 'shift') return setShift(!shift)
    setShift(false)
    if (key.label === 'S⇔D') return setAsParts(!asParts)
    if (key.label === 'AC') {
      setAsParts(false)
      keep()
      setAns(previous)
      setFinished(false)
      return setState(EMPTY)
    }
    if (key.label === '=') {
      if (!sum) return
      keep()
      return setFinished(true)
    }
    if (!key.run) return
    setFinished(false)
    // אחרי =: מקש הזזה ממשיך לערוך את התרגיל, פעולה ממשיכה מהתוצאה, ומספר מתחיל מחדש
    if (finished && !key.moves) {
      setAsParts(false)
      setAns(previous)
      return setState(key.run(key.continues ? insert(EMPTY, 'Ans') : EMPTY))
    }
    setState(key.run(state))
  }

  return (
    <div ref={sheet} className="keypad calculator" data-open onMouseDown={(e) => e.preventDefault()}>
      <div className="key-board">
        <button type="button" className="hide" aria-label="סגירת המחשבון" onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 9l7 7 7-7" />
          </svg>
        </button>
        <div
          ref={screen}
          className="calc-screen"
          dir="ltr"
          tabIndex={0}
          role="group"
          aria-label="התרגיל והתוצאה"
          onKeyDown={(e) => {
            if (e.key === 'Escape') return onClose()
            if (e.ctrlKey || e.metaKey || e.altKey) return
            const label = TYPED[e.key] ?? (e.key === ',' ? '.' : e.key)
            const key = KEYS.find((k) => k.label === label)
            if (!key) return
            // Enter לא שולח את התשובה של השאלה שמסביב
            e.preventDefault()
            press(key)
          }}
        >
          <div className="calc-input">
            <Screen
              state={state}
              onPlace={(path, at) => {
                setFinished(false)
                setState({ row: state.row, path, at })
              }}
            />
          </div>
          <div className="calc-result" aria-live="polite">
            {sum ? (
              !isNumber(state.row) && (
                <>
                  <span>=</span>
                  {parts ? (
                    <>
                      {parts.top < 0 && <span>−</span>}
                      <span className="calc-frac">
                        <span>{Math.abs(parts.top)}</span>
                        <span>{parts.bottom}</span>
                      </span>
                    </>
                  ) : (
                    <span>{shownResult(sum.value)}</span>
                  )}
                </>
              )
            ) : (
              <span className="muted" dir="rtl">
                {finished || !state.row.length ? '' : 'התרגיל עוד לא שלם'}
              </span>
            )}
          </div>
        </div>
        <div className="calc-keys" dir="ltr">
          {KEYS.map((key) => {
            const now = (shift && key.shift) || key
            return (
              <button
                type="button"
                key={key.name}
                data-key={key.label}
                data-look={key.look}
                aria-label={now.name}
                aria-pressed={key.name === 'shift' ? shift : undefined}
                onClick={() => press(now)}
              >
                {key.shift && <small aria-hidden="true"><Label text={shift ? key.label : key.shift.label} /></small>}
                <Label text={now.label} />
              </button>
            )
          })}
        </div>
        {onCopy && (
          <button
            type="button"
            className="button primary calc-copy"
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
  )
}

