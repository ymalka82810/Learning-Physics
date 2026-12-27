import { useMemo } from 'react'
import { SceneView } from '../engine/SceneView'
import { NumberField } from '../play/NumberField'
import { Picker } from '../play/Picker'
import { parseAnswer } from '../questions/engine'
import { TextWithUnits } from '../questions/Formula'
import { GRAPH_KINDS, graphProblem, MAX_POINTS, quantityName, taskGraphScene, unitOf, type GraphKind, type TaskGraph } from './graph'
import { problemClass } from './problemClass'
import { FoldArrow } from '../shared/FoldArrow'

/** מה שכתוב בטופס, גם כשזה עוד לא מספר */
export interface GraphDraft {
  kind: GraphKind
  vector: boolean
  points: { t: string; v: string }[]
  tMax: string
  min: string
  max: string
}

export const newGraph = (): GraphDraft => ({ kind: 'v', vector: true, points: [{ t: '0', v: '' }, { t: '', v: '' }], tMax: '', min: '', max: '' })

export const draftOf = (g: TaskGraph): GraphDraft => ({
  kind: g.kind,
  vector: g.vector,
  points: g.points.map((p) => ({ t: String(p.t), v: String(p.v) })),
  tMax: g.tMax === undefined ? '' : String(g.tMax),
  min: g.min === undefined ? '' : String(g.min),
  max: g.max === undefined ? '' : String(g.max),
})

const num = (text: string) => parseAnswer(text) ?? NaN

/** הגרף שיוצא מהטופס. שורות ריקות לגמרי לא נספרות */
export function graphOf(d: GraphDraft): TaskGraph {
  const range = Object.fromEntries((['tMax', 'min', 'max'] as const).flatMap((key) => (Number.isNaN(num(d[key])) ? [] : [[key, num(d[key])]])))
  return { kind: d.kind, vector: d.vector, points: d.points.filter((p) => p.t || p.v).map((p) => ({ t: num(p.t), v: num(p.v) })), ...range }
}

const NOTHING = {}

/** המורה בונה גרף: סוג, תצוגה, נקודות וטווחים, ורואה אותו מתעדכן */
export function GraphForm({ draft, onChange, fixed }: { draft: GraphDraft; onChange: (draft: GraphDraft) => void; /** סוג הגרף כבר נבחר */ fixed?: boolean }) {
  const graph = graphOf(draft)
  const problem = graphProblem(graph)
  const key = JSON.stringify(graph)
  const scene = useMemo(() => (problem ? null : taskGraphScene(graph)), [key])
  const set = (change: Partial<GraphDraft>) => onChange({ ...draft, ...change })
  const point = (i: number, change: Partial<{ t: string; v: string }>) => set({ points: draft.points.map((p, j) => (j === i ? { ...p, ...change } : p)) })
  const unit = <TextWithUnits text={unitOf(draft.kind)} />
  const range = (name: 'tMax' | 'min' | 'max', title: string) => (
    <span>
      <label htmlFor={`graph-${name}`}>{title}</label>
      <NumberField done="סיום" id={`graph-${name}`} value={draft[name]} onChange={(value) => set({ [name]: value })} />
    </span>
  )
  return (
    <div className="graph-form">
        <>
          {!fixed && <Picker label="איזה גרף?" value={draft.kind} options={GRAPH_KINDS} onChange={(kind) => set({ kind })} />}
          <Picker
            label="תצוגה"
            value={draft.vector ? 'vector' : 'scalar'}
            options={[
              { value: 'vector', name: 'וקטורית: עם כיוון וסימן' },
              { value: 'scalar', name: draft.kind === 'x' ? 'סקלרית: הדרך שעברו' : 'סקלרית: גודל בלבד' },
            ]}
            onChange={(v) => set({ vector: v === 'vector' })}
          />
        </>
      <h3>הנקודות בגרף</h3>
      <p className="muted">
        מקלידים את התנועה כמו שהיא, עם מינוס לכיוון ההפוך. {!draft.vector && `התלמידים יראו ${quantityName(draft)}. `}{draft.kind !== 'x' && 'שתי שורות עם אותו זמן הן קפיצה.'}
      </p>
      <div className="points">
        <span>
          זמן <bdi>(s)</bdi>
        </span>
        <span>
          {draft.kind === 'x' ? 'מיקום' : quantityName({ kind: draft.kind, vector: true })} (<bdi dir="ltr">{unit}</bdi>)
        </span>
        <span />
        {draft.points.map((p, i) => (
          <div key={i} className="point">
            <label className="sr" htmlFor={`t-${i}`}>
              זמן בנקודה {i + 1}
            </label>
            <NumberField done="סיום" id={`t-${i}`} value={p.t} onChange={(t) => point(i, { t })} />
            <label className="sr" htmlFor={`v-${i}`}>
              ערך בנקודה {i + 1}
            </label>
            <NumberField done="סיום" id={`v-${i}`} value={p.v} onChange={(v) => point(i, { v })} />
            <button type="button" className="button small delete" aria-label={`להסיר את נקודה ${i + 1}`} disabled={draft.points.length <= 2} onClick={() => set({ points: draft.points.filter((_, j) => j !== i) })}>
              ✕
            </button>
          </div>
        ))}
      </div>
      {draft.points.length < MAX_POINTS && (
        <button type="button" className="button small" onClick={() => set({ points: [...draft.points, { t: '', v: '' }] })}>
          + עוד נקודה
        </button>
      )}
        <details className="chapter-fold">
          <summary className="row">
            <strong>טווחי הצירים</strong>
            <small>{draft.tMax || draft.min || draft.max ? 'לפי מה שבחרתם' : 'לפי הנקודות'}</small>
            <FoldArrow />
          </summary>
          <div className="ranges">
            {range('tMax', 'זמן עד')}
            {range('min', 'ציר אנכי מ־')}
            {range('max', 'ציר אנכי עד')}
          </div>
        </details>
      {scene ? <SceneView scene={scene} revealed skins={NOTHING} /> : <p className={problemClass(problem!)}>{problem}</p>}
    </div>
  )
}

/** גרף מוכן, להצגה בלבד */
export function GraphView({ graph }: { graph: TaskGraph }) {
  const key = JSON.stringify(graph)
  const scene = useMemo(() => taskGraphScene(graph), [key])
  return <SceneView scene={scene} revealed skins={NOTHING} />
}

/** גרף שמצרפים אם רוצים. null כשאין */
export function OptionalGraph({ draft, onChange }: { draft: GraphDraft | null; onChange: (draft: GraphDraft | null) => void }) {
  if (!draft)
    return (
      <button type="button" className="button small" onClick={() => onChange(newGraph())}>
        לבנות גרף
      </button>
    )
  return (
    <>
      <GraphForm draft={draft} onChange={onChange} />
      <button type="button" className="button small delete" onClick={() => onChange(null)}>
        להסיר את הגרף
      </button>
    </>
  )
}
