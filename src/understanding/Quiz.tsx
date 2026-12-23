import { useState, type ReactNode } from 'react'
import { SceneView } from '../engine/SceneView'
import type { Skins } from '../engine/vehicles'
import { Formula, TextWithUnits } from '../questions/Formula'
import { clearRound } from '../practice/round'
import { ForcesBuilder, ForcesDrawing } from './ForcesBuilder'
import { problems, shuffled, TRIES, type Chosen, type Credit } from './logic'
import type { Choice, Diagram, Item } from './types'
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
  /** המשפט על הנקודות בשאלה פתוחה */
  note?: (item: Item) => string
  /** נקרא פעם אחת, אחרי השאלה האחרונה */
  onDone?: (credits: Credit[]) => void
  /** מוצג אחרי השאלה האחרונה */
  end: (credits: Credit[]) => ReactNode
}) {
  const { items, storageKey, skins, onAnswer, onDone, note, end } = props
  const [state, setState] = useState<Saved>(() => {
    const saved = sessionStorage.getItem(storageKey)
    const parsed = saved ? (JSON.parse(saved) as Saved) : null
    return parsed && parsed.at < items.length ? parsed : { credits: [], at: 0, now: START }
  })
  const [finished, setFinished] = useState(false)
  const { credits, at, now } = state
  const item = items[at]!
  const done = now.credit !== null

  function keep(next: Saved) {
    setState(next)
    sessionStorage.setItem(storageKey, JSON.stringify(next))
  }

  /** right: האם התשובה הנוכחית נכונה. next הוא מה שמשתנה בשאלה */
  function answer(right: boolean, next: Partial<Now>) {
    const tries = now.tries + 1
    const credit: Credit | null = right ? (tries === 1 ? 1 : 0.5) : tries >= TRIES ? 0 : null
    keep({ credits, at, now: { ...now, ...next, tries, credit } })
    if (credit !== null) onAnswer(item, credit)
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

  if (finished) return <>{end(credits)}</>

  const scene = item.kind === 'choice' ? item.scene?.() : undefined
  return (
    <article>
      <div className="round">
        <small>
          שאלה {at + 1} מתוך {items.length}
        </small>
        <span className="meter">
          <i style={{ width: `${((at + Number(done)) / items.length) * 100}%` }} />
        </span>
      </div>
      <p className="ask">
        <TextWithUnits text={item.ask} />
      </p>
      {scene && (scene.graph || done) && <SceneView key={`scene-${item.id}`} scene={scene} revealed full={scene.graph} skins={skins} stopped="" />}
      {item.kind === 'choice' ? <Options key={item.id} item={item} now={now} onPick={answer} /> : <Build key={item.id} item={item} now={now} onChange={(chosen) => keep({ credits, at, now: { ...now, chosen } })} onCheck={answer} />}
      <div aria-live="polite">
        {!done && now.feedback.map((text) => (
          <p key={text} className="feedback wrong">
            <TextWithUnits text={text} />
          </p>
        ))}
        {!done && now.tries > 0 && <p className="muted">נשאר ניסיון אחד.</p>}
        {!done && note && <p className="muted">{note(item)}</p>}
        {done && (
          <>
            <div className={now.credit ? 'feedback right' : 'feedback hint'}>
              <strong>{now.credit ? 'נכון! ' : 'לא הפעם. זה ההסבר: '}</strong>
              <TextWithUnits text={item.why} />
            </div>
            {item.kind === 'choice' && item.math && (
              <p className="math" dir="ltr">
                <Formula math={item.math} />
              </p>
            )}
            <div className="actions">
              <button className="button primary" onClick={onward}>
                {at + 1 < items.length ? 'לשאלה הבאה' : 'לסיכום'}
              </button>
            </div>
          </>
        )}
      </div>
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
                onCheck(found.length === 0, { feedback: found })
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
