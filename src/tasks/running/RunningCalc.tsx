import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import '../../calculator/calculator.css'
import { ARROWS, KEYS } from '../../calculator/keys'
import { Label, Screen } from '../../calculator/Screen'
import { showAnswer } from '../../questions/engine'
import { Formula } from '../../questions/Formula'
import { Say, Unit } from '../chain/ui'
import { typedState } from './presses'
import type { Running } from './useRunning'
import './running.css'

/** מהרוחב הזה יש מקום למחשבון שלם ליד הטופס. זהה ל־running.css */
const WIDE = '(min-width: 1100px)'
const watch = (change: () => void) => {
  const query = window.matchMedia(WIDE)
  query.addEventListener('change', change)
  return () => query.removeEventListener('change', change)
}

const nowhere = () => {}

/** החישוב של האתר, רץ מול המורה: במחשב מחשבון שלם בצד, ובטלפון רק שורת החישוב, מלמעלה */
export function RunningCalc({ run }: { run: Running }) {
  const wide = useSyncExternalStore(watch, () => window.matchMedia(WIDE).matches)
  const app = document.querySelector('.app')
  if (!app) return null
  return createPortal(wide ? <Side run={run} /> : <Strip run={run} />, app)
}

/** שורת החישוב: מה שהוקלד עד עכשיו, והתוצאה אחרי = */
function Exercise({ run: { shown, pressed } }: { run: Running }) {
  const box = useRef<HTMLDivElement>(null)
  const state = useMemo(() => typedState(shown?.presses.slice(0, pressed) ?? []), [shown, pressed])
  const over = !!shown?.presses.length && pressed > shown.presses.length
  // תרגיל ארוך נגלל עם ההקלדה
  useEffect(() => {
    const input = box.current
    if (input) input.scrollLeft = input.scrollWidth
  }, [state])
  return (
    <>
      <div ref={box} className="calc-input">
        {shown && !shown.presses.length ? <Formula math={shown.math} /> : <Screen state={over || !shown ? { ...state, path: [], at: -1 } : state} onPlace={nowhere} />}
      </div>
      <div className="calc-result">
        {over && (
          <span className="run-value">
            = {showAnswer(shown.value!)}
            {shown.unit && (shown.unit === '°' ? '°' : <> <Unit u={shown.unit} /></>)}
          </span>
        )}
      </div>
    </>
  )
}

function Side({ run }: { run: Running }) {
  const { shown, pressed, running, any } = run
  const now = running ? shown?.presses[pressed - 1]?.key : undefined
  const equals = running && !!shown?.presses.length && pressed > shown.presses.length
  const lit = (label: string) => (now === label || (equals && label === '=') ? '' : undefined)
  return (
    <aside className="run-side" aria-label="החישוב של האתר">
      <div className="run-head">
        <strong>החישוב של האתר</strong>
        {any && (
          <button type="button" className="button small" onClick={running ? run.finish : run.again}>
            {running ? 'לדלג לסוף' : 'להריץ שוב'}
          </button>
        )}
      </div>
      <div className="run-what">
        {shown ? (
          <>
            <p>
              <Say text={shown.text || shown.label} />
            </p>
            {shown.presses.length > 0 && shown.math && (
              <div className="run-formula" dir="ltr">
                <Formula math={shown.math} />
              </div>
            )}
          </>
        ) : (
          <p className="muted">{any ? 'עוד רגע מתחילים.' : 'ממלאים את הסעיף ובוחרים מה לשאול, והחישוב ירוץ כאן.'}</p>
        )}
      </div>
      <div className="calc-screen" dir="ltr">
        <Exercise run={run} />
      </div>
      {/* המקשים רק מראים מה נלחץ */}
      <div className="calc-keys" dir="ltr" aria-hidden="true">
        <div className="calc-arrows">
          {ARROWS.map((key) => (
            <span key={key.name} data-key={key.label} data-lit={lit(key.label)}>
              {key.label}
            </span>
          ))}
        </div>
        {KEYS.map((key) => (
          <span key={key.name} data-key={key.label} data-look={key.look} data-lit={lit(key.label)}>
            {key.shift && (
              <small>
                <Label text={key.shift.label} />
              </small>
            )}
            <Label text={key.label} />
          </span>
        ))}
      </div>
    </aside>
  )
}

/** כמה זמן השורה נשארת אחרי החישוב האחרון */
const STAY = 3500

function Strip({ run }: { run: Running }) {
  const { shown, running, any, finish } = run
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (running) return setOpen(true)
    const timer = setTimeout(() => setOpen(false), STAY)
    return () => clearTimeout(timer)
  }, [running])
  if (!open || !any || !shown) return null
  return (
    <aside className="run-strip" aria-label="החישוב של האתר">
      <div className="run-head">
        <p>
          <Say text={shown.text || shown.label} />
        </p>
        <button
          type="button"
          aria-label="סגירת החישוב"
          onClick={() => {
            finish()
            setOpen(false)
          }}
        >
          ×
        </button>
      </div>
      {shown.presses.length > 0 && shown.math && (
        <div className="run-formula" dir="ltr">
          <Formula math={shown.math} />
        </div>
      )}
      <div className="run-line" dir="ltr">
        <Exercise run={run} />
      </div>
    </aside>
  )
}
