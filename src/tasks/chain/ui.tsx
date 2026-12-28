import { useMemo, useRef, type ReactNode } from 'react'
import { useSession } from '../../account/session'
import { SceneView } from '../../engine/SceneView'
import { activeSkins } from '../../game/rules'
import { NumberField } from '../../play/NumberField'
import { showAnswer } from '../../questions/engine'
import { TextWithUnits } from '../../questions/Formula'
import { said } from '../../shared/notation'
import { GraphView } from '../GraphForm'
import { problemClass } from '../problemClass'
import { TaskImage } from '../TaskImage'
import { givensOf } from './engine'
import { liveScene } from './scene'
import { groundIn, withGround } from '../../engine/ground'
import { f, sectionName } from './say'
import { topicOf } from './topics'
import { givenGraph } from './topics/graphs'
import type { Answer, Solved, Start, Step } from './types'

/* חלקים קטנים שמשותפים למסכי המורה והתלמיד בשאלה בסעיפים */

export const Unit = ({ u }: { u: string }) => (
  <bdi dir="ltr">
    <TextWithUnits text={u} />
  </bdi>
)

/** כמות אחת: סימון (x₀ = ), מינוס, מספר ויחידה. לא מתפצלת לשתי שורות */
const QUANTITY = /((?:(?<![A-Za-zΑ-ωΔ])[A-Za-zΑ-ωΔ][A-Za-z₀-₉ₐ-ₜ̄²]{0,3} = )?(?:(?<![א-ת0-9]־?)[−-])?\d+(?:[.,]\d+)*(?:°|%| (?:m\/sec²|m\/sec|m\/s²|m\/s|km\/h|km|kg|cm|mm|ms|min|sec|ton|m|s|N|h|g)(?![\w/²]))?)/

/** משפט שיש בו כמויות: כל מספר עם היחידה שלו נשאר משמאל לימין, כמו בספר. own: טקסט שהמורה כתב, בלי להחליף בו סימונים */
export function Say({ text, own }: { text: string; own?: boolean }) {
  return (own ? text : said(text)).split(QUANTITY).map((part, i) =>
    i % 2 ? (
      <bdi key={i} dir="ltr" className="qty">
        <TextWithUnits text={part} />
      </bdi>
    ) : (
      part
    ),
  )
}

/** גולל להסבר למה אי אפשר, ומדגיש אותו. בכל לחיצה מחדש */
export function pointAt(element: Element | null | undefined) {
  if (!(element instanceof HTMLElement)) return
  element.scrollIntoView({ block: 'center', behavior: 'smooth' })
  element.removeAttribute('data-flash')
  void element.offsetWidth
  element.setAttribute('data-flash', '')
}

/** שורה אחת בראש מסך: מה עושים כאן */
export const Help = ({ children }: { children: ReactNode }) => <p className="what-now">{children}</p>

/** הכפתור הראשי, תמיד באותו מקום. why: למה אי אפשר ללחוץ עכשיו */
export function Main({ label, onClick, why, second }: { label: string; onClick: () => void; why?: string | null; second?: ReactNode }) {
  const reason = useRef<HTMLParagraphElement>(null)
  return (
    <div className="builder-foot">
      {why && (
        <p ref={reason} className={problemClass(why)}>
          <Say text={why} />
        </p>
      )}
      <button type="button" className="button primary big" aria-disabled={!!why || undefined} onClick={() => (why ? pointAt(document.querySelector('.card[data-bad]') ?? reason.current) : onClick())}>
        {label}
      </button>
      {second}
    </div>
  )
}

export function Cards<V extends string>({ options, value, onPick }: { options: { value: V; name: string; about: string }[]; value?: V; onPick: (value: V) => void }) {
  return (
    <div className="choices-list">
      {options.map((o) => (
        <button type="button" key={o.value} className="choice-card" aria-pressed={value === undefined ? undefined : value === o.value} onClick={() => onPick(o.value)}>
          <strong>{o.name}</strong>
          <span>{o.about}</span>
        </button>
      ))}
    </div>
  )
}

/** מתג עם הסבר: מה קורה כשהוא כבוי ומה כשהוא דולק */
export function Toggle({ label, on, set, off, onText }: { label: string; on: boolean; set: (on: boolean) => void; off: string; onText: string }) {
  return (
    <div className="toggle">
      <label className="check">
        <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} />
        {label}
      </label>
      <p className="muted">{on ? onText : off}</p>
    </div>
  )
}

/** שדה מספר עם כותרת ויחידה */
export function Num({ id, label, unit, note, text, onText }: { id: string; label: string; unit?: string; note?: string; text: string; onText: (text: string) => void }) {
  return (
    <div className="num">
      <label htmlFor={id}>{label}</label>
      <div className="answer">
        <NumberField done="סיום" id={id} value={text} onChange={onText} />
        {unit && <Unit u={unit} />}
      </div>
      {note && <small className="muted">{note}</small>}
    </div>
  )
}

const NOTHING = {}
/** הסקינים של מי שמחובר, כדי שמה שהרוויח ייראה גם במטלות ובמבחנים */
export function useMySkins() {
  const { profile } = useSession()
  return useMemo(() => (profile ? activeSkins(profile) : NOTHING), [profile])
}

/** המקרה של הסעיף, זז. solved משתנה בכל חישוב, ולכן הציור נבנה מחדש רק כשהנתונים השתנו */
export function useLive(start: Start, step: Step, solved: Solved | undefined, g: number) {
  const key = JSON.stringify([start.topic, start.names, start.story, start.points, start.view, step.type, step.asks, solved?.before, solved?.dt, solved?.problem, g])
  return useMemo(() => {
    const scene = solved && !solved.past ? liveScene(start, step, solved, g) : null
    // קרח, שלג או בוץ שכתובים בסיפור של השאלה
    const ground = groundIn(start.story ?? '')
    return scene && ground ? withGround(scene, ground) : scene
  }, [key])
}
export function Live({ start, step, solved, g }: { start: Start; step: Step; solved: Solved; g: number }) {
  const skins = useMySkins()
  const scene = useLive(start, step, solved, g)
  return scene && <SceneView scene={scene} revealed={false} skins={skins} />
}

/** הסיפור, הנתונים, והתמונה או הגרף שהתלמיד מקבל */
export function StoryView({ start, g, steps }: { start: Start; g: number; steps?: Step[] }) {
  const graph = givenGraph(start)
  return (
    <>
      {start.story && (
        <p className="ask">
          <Say own text={start.story} />
        </p>
      )}
      <ul className="known">
        {givensOf(start, g, steps).map((text) => (
          <li key={text}>
            <Say text={text} />
          </li>
        ))}
      </ul>
      {start.image && <TaskImage id={start.image} />}
      {graph && graph.points.length > 1 && <GraphView graph={graph} />}
    </>
  )
}

/** ״התשובה: 12 m״, למורה או אחרי שמותר לראות תשובות */
export function AnswerValue({ answer }: { answer: Pick<Answer, 'value' | 'unit' | 'marks' | 'words'> }) {
  if (answer.words) return <Say own text={answer.words[answer.value] ?? ''} />
  if (answer.marks) return <>{answer.marks.filter((_, i) => Math.floor(answer.value / 2 ** i) % 2).join(', ') || 'שום דבר'}</>
  return (
    <bdi dir="ltr" className="qty">
      <b>{showAnswer(answer.value)}</b>
      {answer.unit === '°' ? '°' : answer.unit && <> <Unit u={answer.unit} /></>}
    </bdi>
  )
}
/** show: איך להציג את הערך, כשהוא לא פשוט מופיע */
export const AnswerList = ({ answers, show }: { answers: Answer[]; show?: (answer: Answer) => ReactNode }) => (
  <div className="answers">
    {answers.map((a) => (
      <p key={a.key}>
        {a.key === 'words' ? 'התשובה' : <Say text={a.label} />}: {show ? show(a) : <AnswerValue answer={a} />}
      </p>
    ))}
  </div>
)

const COLUMNS: Record<string, [name: string, unit: string]> = {
  x: ['מיקום', 'm'], y: ['גובה', 'm'], h: ['גובה', 'm'], v: ['מהירות', 'm/s'], vx: ['מהירות אופקית', 'm/s'], vy: ['מהירות אנכית', 'm/s'],
  x1: ['מיקום 1', 'm'], v1: ['מהירות 1', 'm/s'], x2: ['מיקום 2', 'm'], v2: ['מהירות 2', 'm/s'], h1: ['גובה 1', 'm'], h2: ['גובה 2', 'm'],
}
const SHOWN: Record<string, string[]> = { line: ['x', 'v'], graph: ['x', 'v'], graphx: ['x', 'v'], grapha: ['v'], meet: ['x1', 'v1', 'x2', 'v2'], vertical: ['y', 'v'], throw: ['x', 'y', 'vx', 'vy'], force: ['x', 'v'], slope: ['x', 'v'], lift: ['x', 'v'], rope: ['x', 'v'], pulley: ['x', 'v'], atwood: ['h1', 'h2', 'v1'], stack: ['v1', 'v2'] }

/** ציר הקטעים: איפה הגופים בסוף כל סעיף. למורה בלבד */
export function Timeline({ start, steps, solved }: { start: Start; steps: Step[]; solved: Solved[] }) {
  // בגרף של גודל בלבד אין מיקום להראות
  const columns = (SHOWN[start.topic] ?? []).filter((key) => key !== 'x' || start.view?.vector !== false)
  if (!topicOf(start.topic)?.ends.length || !steps.some((s) => s.end)) return null
  return (
    <div className="timeline">
      <h3>מה קורה, סעיף אחרי סעיף</h3>
      <div>
        <table>
          <thead>
            <tr>
              <th>בסוף</th>
              <th>זמן</th>
              {columns.map((key) => (
                <th key={key}>{COLUMNS[key]![0]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {solved.map((s, i) =>
              steps[i]!.type === 'whatif' || s.past ? null : (
                <tr key={i}>
                  <th>{sectionName(i)}</th>
                  {s.problem && !s.dt ? (
                    <td colSpan={columns.length + 1}>לא אפשרי</td>
                  ) : (
                    [['t', 's'] as const, ...columns.map((key) => [key, COLUMNS[key]![1]] as const)].map(([key, unit]) => (
                      <td key={key}>
                        <bdi dir="ltr">
                          {f(s.after[key] ?? 0)} <Unit u={unit} />
                        </bdi>
                      </td>
                    ))
                  )}
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
