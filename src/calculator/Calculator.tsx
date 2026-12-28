import { useContext, useEffect, useRef, useState } from 'react'
import { unitSign } from '../questions/unitText'
import { calculate } from '../tasks/calc'
import { converted, EMPTY, insert, isNumber, linear, whole, type State } from './editor'
import { FoundContext } from './found'
import { past, remember, type Entry } from './history'
import { ARROWS, KEYS, TYPED, type Key } from './keys'
import { forAnswer, rounded, shownResult, typed } from './line'
import { solutionOf, type Mode } from './Solution'
import { Value } from './Value'
import { Screen, Label } from './Screen'
import './calculator.css'

/** התוצאה הקודמת. נשמרת בין שאלות וסעיפים, עד שסוגרים את האתר */
let previous = 0

/** המקשים המדעיים מקופלים, כדי שהשאלה תיראה. מי שפתח אותם מקבל אותם פתוחים עד שסוגרים את האתר */
let scientific = false
const SCIENTIFIC = new Set(['SHIFT', 'xⁿ', 'x⁻¹', 'sin', 'cos', 'tan', 'log', 'ln', '(−)', 'π'])

const MODES: { mode: Mode; name: string }[] = [
  { mode: 'calc', name: 'חישוב' },
  { mode: 'quadratic', name: 'ריבועית' },
  { mode: 'system', name: 'שני נעלמים' },
]
/** מה כתוב אחרי כל שדה, לפי הסדר */
const AFTER = { quadratic: ['x² +', 'x +', '= 0'], system: ['x +', 'y =', '', 'x +', 'y =', ''] }
const NAMES = { quadratic: ['a', 'b', 'c'], system: ['a₁', 'b₁', 'c₁', 'a₂', 'b₂', 'c₂'] }
const blank = () => ({ quadratic: [EMPTY, EMPTY, EMPTY], system: [EMPTY, EMPTY, EMPTY, EMPTY, EMPTY, EMPTY] })

/** מחשבון שנפתח מתחתית המסך, בתוך תרגיל. בלי onCopy אין שדה להעתיק אליו */
export function Calculator({ onCopy, onClose }: { onCopy?: (text: string) => void; onClose: () => void }) {
  const [state, setState] = useState<State>(EMPTY)
  const [shift, setShift] = useState(false)
  /** אחרי =, כך שמה שמקלידים מתחיל תרגיל חדש */
  const [finished, setFinished] = useState(false)
  const [asParts, setAsParts] = useState(false)
  /** ‏Ans בתרגיל הזה. מתעדכן רק כשמתחילים תרגיל חדש, כדי ש־= לא ישנה את מה שכבר על המסך */
  const [ans, setAns] = useState(previous)
  const [mode, setMode] = useState<Mode>('calc')
  /** במצבי המשוואה יש כמה שדות, והמקשים כותבים בזה שנבחר. לכל מצב השדות שלו */
  const [allFields, setAllFields] = useState(blank)
  const [active, setActive] = useState(0)
  const [full, setFull] = useState(scientific)
  const [history, setHistory] = useState(false)
  const found = useContext(FoundContext)
  const screen = useRef<HTMLDivElement>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const close = useRef(onClose)
  close.current = onClose

  const sum = calculate(linear(state.row, typed(ans)))
  const equation = mode === 'calc' ? null : mode
  const fields = equation ? allFields[equation] : []
  const solution = equation && solutionOf(equation, fields.map((field) => calculate(linear(field.row, typed(ans)))?.value), asParts)
  const setFields = (next: State[]) => equation && setAllFields({ ...allFields, [equation]: next })

  // גם תרגיל שסוגרים באמצע נשמר, כדי שאפשר יהיה לחזור אליו
  const last = useRef({ row: state.row, ans })
  last.current = { row: state.row, ans }
  useEffect(() => () => remember(last.current.row, typed(last.current.ans)), [])

  useEffect(() => {
    screen.current?.focus({ preventScroll: true })
    // נגיעה בשדה אחר או במחשבון אחר סוגרת, כדי שלא יהיו שתי מקלדות. הכפתור של המחשבון הזה סוגר בעצמו. בלחיצה ולא בקבלת הסמן:
    // סגירה מוקדמת מזיזה את השדה לפני שהאצבע עלתה, והלחיצה הולכת לאיבוד
    const elsewhere = (e: MouseEvent) => {
      const target = e.target as Element
      if (!sheet.current?.contains(target) && target.closest('input, textarea, .calc-open:not([aria-expanded="true"])')) close.current()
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
  }, [state, allFields, mode])

  const keep = () => {
    if (!sum) return
    previous = sum.value
    if (!equation) remember(state.row, typed(ans))
  }

  const edit = (next: State) => setFields(fields.map((field, i) => (i === active ? next : field)))
  const goTo = (i: number) => setActive((i + fields.length) % fields.length)

  function pressInEquation(key: Key) {
    if (key.label === 'AC') {
      setFields(fields.map(() => EMPTY))
      return setActive(0)
    }
    if (key.label === '=') return goTo(active + 1)
    if (!key.run) return
    const field = fields[active]!
    const next = key.run(field)
    // חץ שאין לו לאן לזוז בתוך השדה עובר לשדה הסמוך
    const stuck = next.at === field.at && next.path.length === field.path.length && next.path.every((step, i) => step.row === field.path[i]!.row && step.item === field.path[i]!.item)
    if (stuck && key.label === '▶') return goTo(active + 1)
    if (stuck && key.label === '◀') return goTo(active - 1)
    edit(next)
  }

  /** מספר מוכן מסעיף קודם. אחרי = הוא מתחיל תרגיל חדש, כמו ספרה */
  function recall(value: number) {
    setHistory(false)
    const item = whole(typed(rounded(value)))
    if (equation) return edit(insert(fields[active]!, item))
    setFinished(false)
    if (!finished) return setState(insert(state, item))
    setAns(previous)
    setState(insert(EMPTY, item))
  }

  function convert(sign: '÷' | '×') {
    keep()
    const next = converted(state.row, sign)
    // מה שימשיך מהתוצאה (‏× אחרי ההמרה) צריך להמשיך מהמספר המומר. ‏Ans שבתוך התרגיל נשאר כמו שהיה
    const result = calculate(linear(next.row, typed(ans)))
    if (result) {
      previous = result.value
      remember(next.row, typed(ans))
    }
    setState(next)
    setAsParts(false)
    setFinished(true)
  }

  function reopen({ row }: Entry) {
    keep()
    setAns(previous)
    setState({ row, path: [], at: row.length })
    setMode('calc')
    setFinished(false)
    setHistory(false)
  }

  function press(key: Key) {
    setHistory(false)
    if (key.name === 'shift') return setShift(!shift)
    setShift(false)
    if (key.label === 'S⇔D') return setAsParts(!asParts)
    if (equation) return pressInEquation(key)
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
    <div ref={sheet} className="keypad calculator" data-compact={full ? undefined : ''} data-open onMouseDown={(e) => e.preventDefault()}>
      <div className="key-board">
        <div className="calc-head">
          <div className="calc-modes">
            {MODES.map((m) => (
              <button
                type="button"
                key={m.mode}
                aria-pressed={mode === m.mode}
                onClick={() => {
                  setHistory(false)
                  setMode(m.mode)
                  setActive(0)
                }}
              >
                {m.name}
              </button>
            ))}
          </div>
          <button type="button" className="hide" aria-label="סגירת המחשבון" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>
        </div>
        {history && (
          <div className="calc-history" dir="ltr" role="group" aria-label="תרגילים קודמים">
            {past().map((entry, i) => (
              <button type="button" key={i} onClick={() => reopen(entry)}>
                <span className="calc-was">
                  <Screen state={{ row: entry.row, path: [], at: -1 }} onPlace={() => reopen(entry)} />
                </span>
                <span>= {shownResult(entry.value)}</span>
              </button>
            ))}
            {!past().length && (
              <p className="muted" dir="rtl">
                עוד אין תרגילים קודמים.
              </p>
            )}
          </div>
        )}
        <div
          hidden={history}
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
            const key = [...ARROWS, ...KEYS].find((k) => k.label === label)
            if (!key) return
            // Enter לא שולח את התשובה של השאלה שמסביב
            e.preventDefault()
            press(key)
          }}
        >
          {equation ? (
            <>
              <div className="calc-coefficients" data-mode={equation}>
                {fields.map((field, i) => (
                  <div key={`${equation}${i}`} className="calc-term">
                    <div className="calc-field" data-active={active === i || undefined} aria-label={NAMES[equation][i]} onClick={() => setActive(i)}>
                      {!field.row.length && active !== i && <span className="calc-name">{NAMES[equation][i]}</span>}
                      <div className="calc-input">
                        <Screen
                          state={active === i ? field : { ...field, at: -1 }}
                          onPlace={(path, at) => {
                            setActive(i)
                            setFields(fields.map((f, j) => (j === i ? { row: f.row, path, at } : f)))
                          }}
                        />
                      </div>
                    </div>
                    <span>{AFTER[equation][i]}</span>
                  </div>
                ))}
              </div>
              <div className="calc-solution" aria-live="polite">
                {solution!.view}
              </div>
            </>
          ) : (
            <>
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
                  <Value value={sum.value} asParts={asParts} />
                </>
              )
            ) : (
              <span className="muted" dir="rtl">
                {finished || !state.row.length ? '' : 'התרגיל עוד לא שלם'}
              </span>
            )}
          </div>
            </>
          )}
        </div>
        <div className="calc-extra">
          <div className="calc-tools">
            <button type="button" aria-pressed={history} onClick={() => setHistory(!history)}>
              היסטוריה
            </button>
            <button
              type="button"
              className="calc-more"
              aria-pressed={full}
              onClick={() => {
                scientific = !full
                setFull(scientific)
                setShift(false)
              }}
            >
              מדעי
            </button>
            {!equation && (
              <>
                <button type="button" disabled={!sum} onClick={() => convert('÷')} aria-label="מקמ״ש למטר לשנייה">
                  קמ״ש <bdi>←</bdi> מ׳/ש׳
                </button>
                <button type="button" disabled={!sum} onClick={() => convert('×')} aria-label="ממטר לשנייה לקמ״ש">
                  מ׳/ש׳ <bdi>←</bdi> קמ״ש
                </button>
              </>
            )}
          </div>
          {found.length > 0 && (
            <div className="calc-found" role="group" aria-label="תוצאות מסעיפים קודמים">
              {found.map((f, i) => (
                <button type="button" key={i} onClick={() => recall(f.value)}>
                  <small>
                    {f.letter}׳{f.name && ` · ${f.name}`}
                  </small>
                  <bdi dir="ltr">
                    {shownResult(f.value)}
                    {f.unit && (unitSign(f.unit) === '°' ? '°' : ` ${unitSign(f.unit)}`)}
                  </bdi>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="calc-keys" dir="ltr">
          <div className="calc-arrows" role="group" aria-label="חיצים">
            {ARROWS.map((key) => (
              <button type="button" key={key.name} data-key={key.label} aria-label={key.name} onClick={() => press(key)}>
                {key.label}
              </button>
            ))}
          </div>
          {KEYS.filter((key) => full || !SCIENTIFIC.has(key.label)).map((key) => {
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
                {full && key.shift && <small aria-hidden="true"><Label text={shift ? key.label : key.shift.label} /></small>}
                <Label text={now.label} />
              </button>
            )
          })}
        </div>
        {onCopy && (
          <div className="calc-copies">
            {(solution ? solution.answers : sum ? [{ name: '', value: sum.value }] : []).map(({ name, value }, _, all) => (
              <button
                type="button"
                key={name}
                className="button primary calc-copy"
                onClick={() => {
                  keep()
                  if (equation) previous = value
                  onCopy(forAnswer(value))
                  onClose()
                }}
              >
                {all.length === 1 ? 'להעתיק לתשובה' : `להעתיק את ${name}`}
              </button>
            ))}
            {!(solution ? solution.answers.length : sum) && (
              <button type="button" className="button primary calc-copy" disabled>
                להעתיק לתשובה
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

