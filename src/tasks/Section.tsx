import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { findSubtopic } from '../../content/topics'
import { SceneView } from '../engine/SceneView'
import { NumberField } from '../play/NumberField'
import { CalcButton } from '../calculator/CalcButton'
import { FoundContext } from '../calculator/found'
import { ownResults } from './ownResults'
import { Formulas } from '../practice/LessonPage'
import { Formula, TextWithUnits } from '../questions/Formula'
import { readAnswer, unitText } from '../questions/unitText'
import { said } from '../shared/notation'
import { Letters } from '../questions/Letters'
import { shownSteps } from '../questions/shownSteps'
import { AnswerValue, Live, Say, StoryView, useMySkins } from './chain/ui'
import { LETTERS } from './chain/say'
import { GraphView } from './GraphForm'
import { PartContext } from './PartContext'
import { headOf, hideLinked, stemOf } from './parts'
import { chainOf, recapOf, pastText, sectionText, shuffled, slotLabel, slotsOf, type Slot } from './slots'
import { TaskImage } from './TaskImage'
import type { Item } from './tasks'
import type { Answers, Verdict } from './marking'
import '../practice/question.css'
import './section.css'
import { FoldArrow } from '../shared/FoldArrow'

/*
 * סעיף אחד כמו שהתלמיד רואה אותו, במטלה ובמבחן: הסיפור, מה שכבר ענה, השאלה ושדות התשובה.
 */

/** מה שכתוב בשדות. texts נשמר גם כשזה עוד לא מספר, ו־other אומר שנבחר ״אחר״ */
export interface Typed {
  answers: Answers
  texts: Record<string, string>
  other: Record<string, boolean>
}
export function useTyped(initial: Answers) {
  const [typed, setTyped] = useState<Typed>(() => ({ answers: initial, texts: Object.fromEntries(Object.entries(initial).map(([id, value]) => [id, String(value)])), other: {} }))
  function set(id: string, value: number | null, more: { text?: string; other?: boolean } = {}) {
    setTyped((old) => {
      const answers = { ...old.answers }
      if (value === null) delete answers[id]
      else answers[id] = value
      return { answers, texts: { ...old.texts, [id]: more.text ?? (value === null ? '' : String(value)) }, other: { ...old.other, [id]: !!more.other } }
    })
  }
  return [typed, set] as const
}
type SetAnswer = ReturnType<typeof useTyped>[1]

/** ״א׳: 12 m, 5 s״ של הסעיפים הקודמים באותה שאלה. רק מה שהתלמיד עצמו כתב */
function Earlier({ items, at, answers, sign }: { items: Item[]; at: number; answers: Answers; sign?: (slot: Slot) => string }) {
  const head = headOf(items, at)
  if (head === at) return null
  // כל מה שהיה בסעיפים הקודמים נשאר כאן, כי נתון מלפני שני סעיפים נחוץ לפעמים
  return (
    <details className="chapter-fold so-far" open>
      <summary className="row">
        <strong>מה היה עד עכשיו</strong>
        <small>ומה עניתם</small>
        <FoldArrow />
      </summary>
      <ul className="extras found mine">
        {items.slice(head, at).map((_, k) => {
          const i = head + k
          // פתיח של שאלה בלי פתיח הוא הסעיף הראשון, והוא כבר מוצג מעל
          const question = chainOf(items, i) || (i === head && !stemOf(items, at)) ? null : hideLinked(items, i)
          return (
            <li key={i}>
              <strong className="so-line">סעיף {LETTERS[k]}׳</strong>
              {pastText(items, i).map(({ text, own }) => (
                <span key={text} className="so-line">
                  <Say own={own} text={text} />
                </span>
              ))}
              {question && <span className="so-line">{question.text}</span>}
              {question?.math && (
                <span className="so-line math" dir="ltr">
                  {question.math.map((math) => (
                    <Formula key={math} math={math} />
                  ))}
                </span>
              )}
              {slotsOf(items, i).map((slot) => (
                <span key={slot.id} className="so-line">
                  {slot.label && slot.ask ? <><Say text={slot.label} />: </> : 'עניתם: '}
                  <Given slot={slot} value={answers[slot.id]} /> {sign?.(slot)}
                </span>
              ))}
            </li>
          )
        })}
      </ul>
    </details>
  )
}
export const Given = ({ slot, value }: { slot: Slot; value: number | undefined }) => (value === undefined ? <>בלי תשובה</> : <b><Say own text={slotLabel(slot, value)} /></b>)

const TOPIC_LESSONS: Record<string, string[]> = {
  line: ['velocity-2', 'velocity-5', 'velocity-7'], graph: ['velocity-6', 'velocity-5'], graphx: ['velocity-6', 'velocity-5'], grapha: ['velocity-6', 'velocity-5'], graphF: ['velocity-6', 'newton-4'], meet: ['velocity-4', 'velocity-7'], vertical: ['fall-1', 'fall-2'], throw: ['fall-4', 'fall-3', 'fall-2'],
  force: ['newton-4', 'newton-8', 'newton-10', 'velocity-7'], slope: ['newton-9', 'newton-12', 'velocity-7'], lift: ['newton-5', 'velocity-7'], rope: ['newton-7', 'newton-8'], pulley: ['newton-13', 'newton-9'],
  atwood: ['newton-7', 'newton-4', 'velocity-7'], stack: ['newton-11', 'newton-10'], vectors: ['math-2', 'newton-1'], net: ['newton-1', 'newton-4'], units: ['units-1'],
}
function lessonsOf(items: Item[], at: number) {
  const item = items[at]!
  const ids = item.kind === 'site' ? [item.subtopicId] : item.kind === 'chain' ? (TOPIC_LESSONS[chainOf(items, at)?.start.topic ?? ''] ?? []) : []
  return ids.flatMap((id) => findSubtopic(id)?.subtopic ?? [])
}

export function SectionBody(props: {
  items: Item[]
  at: number
  answers: Answers
  /** ✓ או ✗ ליד תשובה קודמת, במטלה */
  sign?: (slot: Slot) => string
  noHints?: boolean
  noFormulas?: boolean
  /** מותר לראות את כל הציור */
  revealed?: boolean
  children: ReactNode
}) {
  const { items, at, answers, sign, noHints, noFormulas, revealed, children } = props
  const skins = useMySkins()
  const chain = chainOf(items, at)
  const question = useMemo(() => (chain ? null : hideLinked(items, at)), [items, at])
  const lessons = noFormulas ? [] : lessonsOf(items, at)
  const step = chain?.steps[chain.index]
  const solved = chain?.solved[chain.index]
  const recap = recapOf(items, at)
  return (
    <FoundContext.Provider value={ownResults(items, at, answers)}>
    <article className="question section">
      {chain ? (
        <>
          <details className="chapter-fold" open={chain.index === 0 || undefined}>
            <summary className="row">
              <strong>הסיפור והנתונים</strong>
              <small>לחיצה פותחת וסוגרת</small>
              <FoldArrow />
            </summary>
            <div className="extras">
              <StoryView start={chain.start} g={chain.g} steps={chain.steps} />
            </div>
          </details>
          <Earlier items={items} at={at} answers={answers} sign={sign} />
          {recap && (
            <p className="feedback hint">
              <Say text={recap} />
            </p>
          )}
          {step!.live && !solved!.problem && <Live start={chain.start} step={step!} solved={solved!} g={chain.g} />}
          {sectionText(items, at).map((text) => (
            <p key={text} className="ask">
              <Say own={text === step!.note || text === step!.words?.text} text={text} />
            </p>
          ))}
        </>
      ) : question ? (
        <>
          <PartContext items={items} at={at} />
          <Earlier items={items} at={at} answers={answers} sign={sign} />
          {question.text && <p className="ask">{question.text}</p>}
          {question.image && <TaskImage id={question.image} />}
          {question.math && (
            <p className="math given" dir="ltr">
              {question.math.map((math) => (
                <Formula key={math} math={math} />
              ))}
            </p>
          )}
          {question.scene && <SceneView scene={question.scene} revealed={!!revealed} skins={skins} />}
        </>
      ) : (
        <p>השאלה הזאת כבר לא קיימת באתר, והיא נחשבת לכם כנכונה.</p>
      )}
      {children}
      {!noHints && question?.hint && (
        <details className="chapter-fold">
          <summary className="row">רמז<FoldArrow /></summary>
          <p className="extras">{said(question.hint)}</p>
        </details>
      )}
      {lessons.length > 0 && (
        <details className="chapter-fold">
          <summary className="row">נוסחאות<FoldArrow /></summary>
          <div className="extras">
            {lessons.map((subtopic) => (
              <div key={subtopic.id}>
                {lessons.length > 1 && <h3>{subtopic.title}</h3>}
                <Formulas subtopic={subtopic} />
              </div>
            ))}
          </div>
        </details>
      )}
    </article>
    </FoundContext.Provider>
  )
}

/** שדות התשובה של סעיף. who: מערבב את התשובות לבחירה לפי התלמיד */
export function AnswerFields(props: {
  items: Item[]
  at: number
  typed: Typed
  set: SetAnswer
  who?: string
  locked: (slot: Slot) => boolean
  /** מה מוצג מתחת לכל שדה */
  after?: (slot: Slot) => ReactNode
}) {
  const { items, at, typed, set, who, locked, after } = props
  const slots = slotsOf(items, at)
  const points = slots.filter((s) => s.graphAt !== undefined)
  const drawn = points.length > 1 && points.every((s) => typed.answers[s.id] !== undefined)
  return (
    <>
      {slots.map((slot, i) => (
        <Fragment key={slot.id}>
          {/* מחוץ ל־fieldset, כי legend תמיד מצויר ראשון */}
          {slot.graphAt !== undefined && slots[i - 1]?.graphAt === undefined && <p>בנו את גרף המהירות כתלות בזמן, מתחילת התנועה ועד סוף התנועה שתוארה. כתבו את המהירות בכל נקודה.</p>}
          <fieldset className="part" disabled={locked(slot)}>
            {slot.ask && (
              <legend>
                <Say text={slot.graphAt === undefined ? slot.ask : slot.label} />
              </legend>
            )}
            <Field slot={slot} typed={typed} set={set} who={who} locked={locked(slot)} />
            {after?.(slot)}
          </fieldset>
        </Fragment>
      ))}
      {drawn && (
        <>
          <p className="muted">כך נראה הגרף שבניתם:</p>
          <GraphView graph={{ kind: 'v', vector: true, points: points.map((s) => ({ t: s.graphAt!, v: typed.answers[s.id]! })) }} />
        </>
      )}
    </>
  )
}

function Field({ slot, typed, set, who, locked }: { slot: Slot; typed: Typed; set: SetAnswer; who?: string; locked: boolean }) {
  const value = typed.answers[slot.id]
  const id = `answer-${slot.id}`
  if (slot.marks)
    return (
      <div className="marks">
        <p className="muted">אפשר לסמן כמה.</p>
        {slot.marks.map((name, i) => {
          const bit = 2 ** i
          const on = value !== undefined && Math.floor(value / bit) % 2 === 1
          return (
            <label key={name} className="check">
              <input type="checkbox" checked={on} onChange={() => set(slot.id, (value ?? 0) + (on ? -bit : bit) || null)} />
              <Say text={name} />
            </label>
          )
        })}
      </div>
    )
  const choices = slot.choices && (who === undefined ? slot.choices : shuffled(slot.choices, slot.id, who))
  // לא מעירים על מינוס או נקודה שרק התחילו להקליד
  const unread = !locked && value === undefined && !/^\s*[−–־-]?[.,]?\s*$/.test(typed.texts[slot.id] ?? '')
  const other = !!slot.other && (typed.other[slot.id] || (value !== undefined && !choices!.some((c) => c.value === value)))
  return (
    <>
      {choices && (
        <div className="choices" role="group" aria-label="התשובות לבחירה">
          {choices.map((c) => (
            <button key={c.value} type="button" className="button" aria-pressed={!other && value === c.value} onClick={() => set(slot.id, !other && value === c.value ? null : c.value)}>
              <Say own text={`${c.label}${slot.unit === '°' ? '°' : slot.unit ? ` ${slot.unit}` : ''}`} />
            </button>
          ))}
          {!other && !locked && <CalcButton />}
          {slot.other && (
            <button type="button" className="button" aria-pressed={other} onClick={() => set(slot.id, null, { other: !other })}>
              אחר
            </button>
          )}
        </div>
      )}
      {(!choices || other) && (
        <div className="answer">
          <label className="sr" htmlFor={id}>
            {slot.label || 'התשובה שלכם'}
          </label>
          <NumberField done="סיום" id={id} value={typed.texts[slot.id] ?? ''} onChange={(text) => set(slot.id, readAnswer(text, slot.unit), { text, other })} />
          {slot.unit && (
            <span>
              <TextWithUnits text={unitText(slot.unit)} />
            </span>
          )}
          {!locked && <CalcButton onCopy={(text) => set(slot.id, readAnswer(text, slot.unit), { text, other })} />}
        </div>
      )}
      {unread && (
        <p className="feedback hint" role="status">
          כתבו מספר בלבד, למשל 12 או 2.5. מה שכתוב עכשיו לא נחשב תשובה.
        </p>
      )}
    </>
  )
}

/** משוב על תשובה אחת. open: מותר כבר לראות את התשובה ואת הדרך */
export function Feedback({ slot, value, verdict, points, open, byHand }: { slot: Slot; value: number | undefined; verdict: Verdict | undefined; /** הניקוד בפועל, 0 עד 1 */ points: number; open: boolean; byHand?: boolean }) {
  const right = points === 1
  // בתשובה מדויקת אין מה להוסיף
  const why = verdict && verdict.kind !== 'right' ? verdict.student : null
  const { steps: lines, letters } = shownSteps(slot.how)
  const steps = open && lines.length > 0 && (
    <>
      <Letters letters={letters} />
      {lines.map((line, i) => (
        <div key={i}>
          <p>
            <Say text={line.text} />
          </p>
          {[line.math, ...(line.then ?? [])].map(
            (math, at) =>
              math && (
                <p key={at} className="step" dir="ltr">
                  <Formula math={math} />
                </p>
              ),
          )}
        </div>
      ))}
    </>
  )
  const exact = verdict?.kind === 'right'
  return (
    <div className="explain" data-right={right || undefined}>
      <p>
        <strong>{value === undefined ? 'בלי תשובה' : right ? (verdict?.kind === 'carried' ? '✓ הדרך נכונה' : '✓ נכון') : points > 0 ? 'נכון בחלקו' : '✗ לא נכון'}</strong>
        {byHand && <small> (הניקוד נקבע על ידי המורה)</small>}
      </p>
      {why && (
        <p>
          <Say text={why} />
        </p>
      )}
      {open && !exact && (
        <p>
          <strong>התשובה:</strong>{' '}
          <AnswerText slot={slot} />
        </p>
      )}
      {steps &&
        (exact ? (
          <details>
            <summary>הדרך המלאה<FoldArrow /></summary>
            {steps}
          </details>
        ) : (
          <>
            <p>
              <strong>מה היה צריך לעשות:</strong>
            </p>
            {steps}
          </>
        ))}
    </div>
  )
}
const AnswerText = ({ slot }: { slot: Slot }) => (slot.choices ? <Say own text={slotLabel(slot, slot.value)} /> : <AnswerValue answer={{ value: slot.value, unit: slot.unit, marks: slot.marks }} />)

/** הנקודות למעבר בין הסעיפים, צמודות לראש המסך */
export interface Dot {
  name: string
  state: 'empty' | 'partial' | 'full' | 'wrong'
  sign: string
  says: string
}
export function TopBar({ dots, at, onOpen, children }: { dots: Dot[]; at: number; onOpen: (at: number) => void; children?: ReactNode }) {
  const row = useRef<HTMLDivElement>(null)
  // הסעיף הנוכחי נשאר גלוי כשיש יותר סעיפים מהרוחב של המסך
  useEffect(() => {
    const now = row.current?.querySelector('[aria-current]')
    if (now) row.current!.scrollBy({ left: now.getBoundingClientRect().left + now.clientWidth / 2 - (row.current!.getBoundingClientRect().left + row.current!.clientWidth / 2) })
  }, [at])
  return (
    <div className="exam-top">
      {children}
      <div className="dots" ref={row} role="group" aria-label="מעבר בין הסעיפים">
        {dots.map((dot, i) => (
          <button key={i} type="button" data-status={dot.state} aria-current={i === at ? 'step' : undefined} aria-label={`${dot.name}${dot.says && `, ${dot.says}`}`} onClick={() => onOpen(i)}>
            {dot.name}
            <small>{dot.sign}</small>
          </button>
        ))}
      </div>
    </div>
  )
}
