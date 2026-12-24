import { useMemo, useRef, type ReactNode } from 'react'
import { SceneView } from '../../src/engine/SceneView'
import { NumberField } from '../../src/play/NumberField'
import { taskGraphScene, type TaskGraph } from '../../src/tasks/graph'
import { TextWithUnits } from '../../src/questions/Formula'
import { parseAnswer } from '../../src/questions/engine'
import { problemClass } from '../../src/tasks/problemClass'
import { f, givens, velocityGraph, type Solved, type Start } from './model'

export const LETTERS = 'אבגדהוזחטי'
export const sectionName = (n: number) => `סעיף ${LETTERS[n] ?? n + 1}׳`

export const Unit = ({ u }: { u: string }) => (
  <bdi dir="ltr">
    <TextWithUnits text={u} />
  </bdi>
)

/** כמות אחת: סימון (x = ), מינוס, מספר ויחידה. לא מתפצלת לשתי שורות */
const QUANTITY = /((?:(?:x₀|x|g) = )?(?:(?<![א-ת0-9]־?)[−-])?\d+(?:[.,]\d+)*(?: (?:m\/s²|m\/s|kg|m|s|N)(?![\w/]))?)/

/** משפט שיש בו כמויות: כל מספר עם היחידה שלו נשאר משמאל לימין, כמו בספר */
export function Say({ text }: { text: string }) {
  const parts = text.split(QUANTITY)
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <bdi key={i} dir="ltr" className="qty">
            <TextWithUnits text={p} />
          </bdi>
        ) : (
          p
        ),
      )}
    </>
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

export function Head({ back, note, title }: { back?: () => void; note?: string; title: string }) {
  return (
    <header className="page-head">
      {back && (
        <button type="button" className="back" aria-label="חזרה" onClick={back}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12.4c5-.7 10-.6 15.4-.3M13.2 5.8c1.8 2.3 3.9 4.4 6.4 6.3-2.6 1.6-4.8 3.6-6.6 6.1" />
          </svg>
        </button>
      )}
      <div>
        {note && <small>{note}</small>}
        <h1>{title}</h1>
      </div>
    </header>
  )
}

const STEPS = ['שאלות', 'הגדרות', 'בדיקה ושליחה']
export function Steps({ now, to }: { now: number; to: (step: number) => void }) {
  return (
    <div className="steps-bar" role="group" aria-label="השלבים">
      <ol>
        {STEPS.map((name, i) => (
          <li key={name} data-state={i < now ? 'done' : i === now ? 'now' : 'next'}>
            {i < now ? (
              <button type="button" onClick={() => to(i)}>
                <b>✓</b>
                {name}
              </button>
            ) : (
              <span aria-current={i === now ? 'step' : undefined}>
                <b>{i + 1}</b>
                {name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}

/** שורה אחת בראש כל מסך: מה עושים כאן */
export const Help = ({ children }: { children: ReactNode }) => <p className="what-now">{children}</p>

/** הכפתור הראשי, תמיד באותו מקום. why: למה אי אפשר ללחוץ עכשיו */
export function Main({ label, onClick, why, second }: { label: string; onClick: () => void; why?: string | null; second?: ReactNode }) {
  const reason = useRef<HTMLParagraphElement>(null)
  return (
    <div className="builder-foot">
      {why && <p ref={reason} className={problemClass(why)}>{why}</p>}
      <button type="button" className="button primary big" aria-disabled={!!why || undefined} onClick={() => (why ? pointAt(document.querySelector('.card[data-bad]') ?? reason.current) : onClick())}>
        {label}
      </button>
      {second}
    </div>
  )
}

export function Cards<V extends string>({ options, value, onPick }: { options: { value: V; name: string; about: string }[]; value?: V; onPick: (v: V) => void }) {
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
export function Toggle({ label, on, set, off, onText }: { label: string; on: boolean; set: (v: boolean) => void; off: string; onText: string }) {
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

/** שדה מספר עם כותרת ויחידה. הערך נשמר כמספר, וריק הוא NaN */
export function Num({ id, label, unit, text, onText }: { id: string; label: string; unit?: string; text: string; onText: (t: string) => void }) {
  return (
    <div className="num">
      <label htmlFor={id}>{label}</label>
      <div className="answer">
        <NumberField done="סיום" id={id} value={text} onChange={onText} />
        {unit && <Unit u={unit} />}
      </div>
    </div>
  )
}
export const toNumber = (text: string) => parseAnswer(text) ?? NaN

export function Graph({ graph }: { graph: TaskGraph }) {
  const key = JSON.stringify(graph)
  const scene = useMemo(() => taskGraphScene(graph), [key])
  return <SceneView scene={scene} revealed skins={{}} />
}

/** הסיפור, הנתונים, והגרף אם רוצים */
export function StoryCard({ start, g, solved }: { start: Start; g: number; solved?: Solved[] }) {
  const graph = solved && velocityGraph(solved)
  return (
    <>
      {start.story && (
        <p className="ask">
          <Say text={start.story} />
        </p>
      )}
      <ul className="givens">
        {givens(start, g).map((t) => (
          <li key={t}>
            <Say text={t} />
          </li>
        ))}
      </ul>
      {graph && <Graph graph={graph} />}
    </>
  )
}

/** ציר הקטעים: איפה הגוף בסוף כל סעיף */
export function Timeline({ solved, kinds }: { solved: Solved[]; kinds: string[] }) {
  return (
    <div className="timeline">
      <h3>מה קורה לגוף, סעיף אחרי סעיף</h3>
      <table>
        <thead>
          <tr>
            <th>בסוף</th>
            <th>זמן</th>
            <th>מיקום</th>
            <th>מהירות</th>
          </tr>
        </thead>
        <tbody>
          {solved.map((s, i) =>
            kinds[i] === 'whatif' ? null : (
            <tr key={i}>
              <th>{sectionName(i)}</th>
              {s.problem && !s.dt ? (
                <td colSpan={3}>לא אפשרי</td>
              ) : (
                <>
                  <td>
                    <bdi dir="ltr">{f(s.after.t)} s</bdi>
                  </td>
                  <td>
                    <bdi dir="ltr">{f(s.after.x)} m</bdi>
                  </td>
                  <td>
                    <bdi dir="ltr">
                      {f(s.after.v)} <Unit u="m/s" />
                    </bdi>
                  </td>
                </>
              )}
            </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  )
}
