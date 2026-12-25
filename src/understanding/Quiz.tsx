import { useState, type ReactNode } from 'react'
import { useInExercise } from '../study/activity'
import { useFilm } from '../engine/film/useFilm'
import { SceneView } from '../engine/SceneView'
import type { Skins } from '../engine/vehicles'
import { Formula, TextWithUnits } from '../questions/Formula'
import { HelpButton } from '../help/HelpButton'
import { clearRound } from '../practice/round'
import { ForcesBuilder, ForcesDrawing } from './ForcesBuilder'
import { misplaced, problems, scrambled, shuffled, TRIES, type Chosen, type Credit } from './logic'
import type { Choice, Diagram, Item, Mistake, Order } from './types'
import { DrawGraph, GuessPlace, Still, TypeAnswer } from './Interactive'
import { PICTURES } from '../../content/understanding/pictures'
import { pictureScene } from './picture'
import './understanding.css'

/** איפה עומדים בשאלה הנוכחית */
interface Now {
  /** מה נבחר בשאלה: המקומות של התשובות השגויות */
  wrong: number[]
  tries: number
  /** null כל עוד השאלה פתוחה */
  credit: Credit | null
  chosen: Chosen
  feedback: string[]
  /** התשובה האחרונה שנבדקה, בשאלות עם כפתור בדיקה */
  tried?: string
  /** בהרכבת פתרון: השורות שנבחרו עד עכשיו, לפי הסדר */
  picked?: number[]
  /** בציור גרף: הערך בכל רגע. בניחוש: המקום של הדגל */
  values?: (number | null)[]
}
const START: Now = { wrong: [], tries: 0, credit: null, chosen: {}, feedback: [] }

interface Saved {
  credits: Credit[]
  at: number
  now: Now
}

/** תשובה בלי עברית היא נוסחה, ומוצגת כמו נוסחה */
function Answer({ text }: { text: string }) {
  return /[א-ת]/.test(text) ? (
    <TextWithUnits text={text} />
  ) : (
    <span dir="ltr">
      <Formula math={text} />
    </span>
  )
}

/**
 * כמה שאלות בזו אחר זו. לכל אחת שני ניסיונות, ואחריה ההסבר.
 * המקום נשמר בלשונית, כדי שרענון לא יחזיר ניסיונות.
 */
export function Quiz(props: {
  items: Item[]
  storageKey: string
  skins: Skins
  /** שאלה נגמרה */
  onAnswer: (item: Item, credit: Credit) => void
  /** נקרא פעם אחת, אחרי השאלה האחרונה */
  onDone?: (credits: Credit[]) => void
  /** מוצג אחרי השאלה האחרונה */
  end?: (credits: Credit[]) => ReactNode
  /** שאלה אחת בתוך שלב או בתוך סבב תרגול: בלי מונה, והכפתור שאחריה ממשיך */
  single?: () => void
  singleLabel?: string
  /** השאלה כבר נפתחה מקישור עזרה */
  noHelp?: boolean
}) {
  const { items, storageKey, skins, onAnswer, onDone, end, single, singleLabel = 'ממשיכים לסעיף', noHelp } = props
  const [state, setState] = useState<Saved>(() => {
    const saved = sessionStorage.getItem(storageKey)
    const parsed = saved ? (JSON.parse(saved) as Saved) : null
    return parsed && parsed.at < items.length ? parsed : { credits: [], at: 0, now: START }
  })
  const [finished, setFinished] = useState(false)
  useInExercise(!finished)
  const { credits, at, now } = state
  const item = items[at]!
  const done = now.credit !== null
  const film = useFilm(skins)

  function keep(next: Saved) {
    setState(next)
    sessionStorage.setItem(storageKey, JSON.stringify(next))
  }

  /** right: האם התשובה הנוכחית נכונה. next הוא מה שמשתנה בשאלה */
  function answer(right: boolean, next: Partial<Now>) {
    // אותה טעות שוב, למשל בלחיצה כפולה, מציגה שוב את ההסבר ולא מבזבזת ניסיון
    if (next.tried !== undefined && next.tried === now.tried) return keep({ credits, at, now: { ...now, ...next } })
    const tries = now.tries + 1
    const credit: Credit | null = right ? (tries === 1 ? 1 : 0.5) : tries >= TRIES ? 0 : null
    keep({ credits, at, now: { ...now, ...next, tries, credit } })
    if (credit === null) return
    onAnswer(item, credit)
    // כשהשאלה נגמרה, מה שקורה באמת מוצג על כל המסך
    const event = item.kind === 'choice' ? item.scene?.() : item.kind === 'guess' ? item.scene() : undefined
    if (event) film.showScene(event, right, right ? 'עניתם נכון. כך זה קורה:' : 'כך זה קורה באמת:')
  }

  function onward() {
    const all = [...credits, now.credit!]
    window.scrollTo(0, 0)
    if (all.length < items.length) return keep({ credits: all, at: at + 1, now: START })
    clearRound(storageKey)
    setState({ ...state, credits: all })
    setFinished(true)
    onDone?.(all)
  }

  if (finished) return <>{end?.(credits)}</>

  const scene = item.kind === 'choice' ? item.scene?.() : undefined
  // ציור של המצב, כל עוד אין על המסך ציור אחר
  const picture = PICTURES[item.id]
  const shown = scene && (scene.graph || done)
  return (
    <article>
      {!single && (
        <div className="round">
          <small>
            שאלה {at + 1} מתוך {items.length}
          </small>
          <span className="meter">
            <i style={{ width: `${((at + Number(done)) / items.length) * 100}%` }} />
          </span>
        </div>
      )}
      <p className="ask">
        <TextWithUnits text={item.ask} />
      </p>
      {picture && !shown && <Still key={`picture-${item.id}`} scene={pictureScene(picture, 'ציור של המצב בשאלה')} skins={skins} />}
      {shown && (
        <div ref={film.figure}>
          <SceneView key={`scene-${item.id}`} scene={scene} revealed full={scene.graph} skins={skins} />
        </div>
      )}
      {film.screen}
      {item.kind === 'choice' && <Options key={item.id} item={item} now={now} onPick={answer} />}
      {item.kind === 'diagram' && <Build key={item.id} item={item} now={now} onChange={(chosen) => keep({ credits, at, now: { ...now, chosen } })} onCheck={answer} />}
      {item.kind === 'mistake' && <Spot key={item.id} item={item} now={now} onPick={answer} />}
      {item.kind === 'graph' && <DrawGraph key={item.id} item={item} values={now.values} done={done} onChange={(values) => keep({ credits, at, now: { ...now, values, feedback: [] } })} onCheck={answer} />}
      {item.kind === 'guess' && <GuessPlace key={item.id} item={item} skins={skins} values={now.values} done={done} onChange={(values) => keep({ credits, at, now: { ...now, values, feedback: [] } })} onCheck={answer} />}
      {item.kind === 'number' && <TypeAnswer key={item.id} item={item} done={done} onCheck={answer} />}
      {item.kind === 'order' && <Arrange key={item.id} item={item} now={now} onChange={(picked) => keep({ credits, at, now: { ...now, picked, feedback: [] } })} onCheck={answer} />}
      <div aria-live="polite">
        {!done && now.feedback.map((text) => (
          <p key={text} className="feedback wrong">
            <TextWithUnits text={text} />
          </p>
        ))}
        {!done && now.tries > 0 && <p className="muted">נשאר ניסיון אחד.</p>}
        {done && (
          <>
            <div className={now.credit ? 'feedback right' : 'feedback hint'}>
              <strong>{now.credit ? 'נכון! ' : 'לא הפעם. זה ההסבר: '}</strong>
              <TextWithUnits text={item.why} />
            </div>
            {(item.kind === 'choice' || item.kind === 'guess' || item.kind === 'number') && item.math && (
              <p className="math" dir="ltr">
                <Formula math={item.math} />
              </p>
            )}
            <div className="actions">
              <button className="button primary" onClick={single ?? onward}>
                {single ? singleLabel : at + 1 < items.length ? 'לשאלה הבאה' : 'לסיכום'}
              </button>
            </div>
          </>
        )}
      </div>
      {!noHelp && <HelpButton question={{ from: 'concept', id: item.id }} />}
    </article>
  )
}

function Options({ item, now, onPick }: { item: Choice; now: Now; onPick: (right: boolean, next: Partial<Now>) => void }) {
  const done = now.credit !== null
  return (
    <div className="guess">
      {shuffled(item).map(({ text, explain }, i) => {
        const tried = now.wrong.includes(i)
        const mark = tried ? 'wrong' : done && explain === null ? 'right' : undefined
        return (
          <button
            key={text}
            className="button"
            data-answer={mark}
            disabled={done || tried}
            onClick={() => (explain === null ? onPick(true, { feedback: [] }) : onPick(false, { wrong: [...now.wrong, i], feedback: [explain] }))}
          >
            <Answer text={text} />
          </button>
        )
      })}
    </div>
  )
}

function Spot({ item, now, onPick }: { item: Mistake; now: Now; onPick: (right: boolean, next: Partial<Now>) => void }) {
  const done = now.credit !== null
  return (
    <>
      <div className="guess lines">
        {item.lines.map((line, i) => {
          const tried = now.wrong.includes(i)
          return (
            <button
              key={line}
              className="button"
              data-answer={tried ? 'wrong' : done && i === item.wrongAt ? 'right' : undefined}
              disabled={done || tried}
              onClick={() =>
                i === item.wrongAt
                  ? onPick(true, { feedback: [] })
                  : onPick(false, { wrong: [...now.wrong, i], feedback: [i < item.wrongAt ? 'השורה הזאת נכונה.' : 'הטעות נמצאת לפני השורה הזאת.'] })
              }
            >
              <Answer text={line} />
            </button>
          )
        })}
      </div>
      {done && (
        <p className="feedback hint">
          כך זה צריך להיות: <Answer text={item.fix} />
        </p>
      )}
    </>
  )
}

function Arrange(props: { item: Order; now: Now; onChange: (picked: number[]) => void; onCheck: (right: boolean, next: Partial<Now>) => void }) {
  const { item, now, onChange, onCheck } = props
  const done = now.credit !== null
  const picked = done ? item.lines.map((_, i) => i) : (now.picked ?? [])
  return (
    <>
      <ol className="solution-order">
        {picked.map((line, i) => (
          <li key={line}>
            <button className="button" disabled={done} onClick={() => onChange(picked.filter((_, at) => at !== i))} aria-label={done ? undefined : 'להוציא את השורה'}>
              <Answer text={item.lines[line]!} />
            </button>
          </li>
        ))}
      </ol>
      {!done && (
        <>
          <p className="muted">{picked.length < item.lines.length ? 'לוחצים על השורות לפי הסדר. לחיצה על שורה שנבחרה מחזירה אותה.' : 'כל השורות במקום.'}</p>
          <div className="guess lines">
            {scrambled(item.id, item.lines.length)
              .filter((line) => !picked.includes(line))
              .map((line) => (
                <button key={line} className="button" onClick={() => onChange([...picked, line])}>
                  <Answer text={item.lines[line]!} />
                </button>
              ))}
          </div>
          <div className="actions">
            <button
              className="button primary"
              disabled={picked.length < item.lines.length}
              onClick={() => {
                const found = misplaced(picked)
                onCheck(found.length === 0, { feedback: found, tried: picked.join() })
              }}
            >
              בדיקה
            </button>
          </div>
        </>
      )}
    </>
  )
}

function Build(props: { item: Diagram; now: Now; onChange: (chosen: Chosen) => void; onCheck: (right: boolean, next: Partial<Now>) => void }) {
  const { item, now, onChange, onCheck } = props
  const done = now.credit !== null
  // אחרי שהשאלה נגמרה מציגים את התרשים הנכון
  return (
    <>
      <ForcesDrawing chosen={done ? item.forces : now.chosen} angle={item.angle} />
      {!done && (
        <>
          <ForcesBuilder diagram={item} chosen={now.chosen} onChange={onChange} />
          <div className="actions">
            <button
              className="button primary"
              disabled={Object.keys(now.chosen).length === 0}
              onClick={() => {
                const found = problems(item, now.chosen)
                onCheck(found.length === 0, { feedback: found, tried: JSON.stringify(now.chosen) })
              }}
            >
              בדיקה
            </button>
          </div>
        </>
      )}
    </>
  )
}
