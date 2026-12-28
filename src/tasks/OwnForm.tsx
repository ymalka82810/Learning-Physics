import { useState, type ReactNode } from 'react'
import { usePreview } from '../account/preview'
import { G } from '../physics/dynamics'
import { NumberField } from '../play/NumberField'
import { Picker, type Option } from '../play/Picker'
import { parseAnswer, showAnswer } from '../questions/engine'
import { Formula, TextWithUnits } from '../questions/Formula'
import { newSeed } from '../questions/random'
import { written } from '../shared/notation'
import { calculate, type Sum } from './calc'
import { CalcField } from './CalcField'
import { wrongAnswers, wrongProblem } from './choices'
import { asksOf, graphProblem, readGraph, type Ask, type TaskGraph } from './graph'
import { draftOf, GraphForm, graphOf, GraphView, newGraph, OptionalGraph, type GraphDraft } from './GraphForm'
import { GRAVITY, lawOf, LAWS, quantityOf, solveLaw } from './laws'
import { newId } from './parts'
import { ImageField } from './ImageField'
import { RunningCalc } from './running/RunningCalc'
import { useRunning } from './running/useRunning'
import type { OwnItem } from './tasks'
import { problemClass } from './problemClass'
import { FoldArrow } from '../shared/FoldArrow'

const LAW_OPTIONS: Option<string>[] = LAWS.map((l) => ({ value: l.id, name: l.name, group: l.group }))

/** סוגי הסעיפים שהמורה בוחר מהם */
export type Kind = OwnItem['by']
export const KINDS: { value: Kind; name: string; about: string }[] = [
  { value: 'law', name: 'חישוב לפי נוסחה', about: 'בוחרים נוסחה וממלאים נתונים. האתר מחשב את התשובה.' },
  { value: 'graph', name: 'קריאה מגרף', about: 'ערך ברגע מסוים, שיפוע או שטח. האתר קורא את התשובה מהגרף.' },
  { value: 'words', name: 'בחירה בין תשובות במילים', about: 'שאלת הבנה, בלי חישוב. אתם כותבים ארבע תשובות.' },
  { value: 'sum', name: 'תרגיל או מספר משלי', about: 'לכל דבר אחר: מקלידים את החישוב או את התשובה.' },
]

export const HOW = [
  { value: 'type', name: 'כותבים את התשובה' },
  { value: 'american', name: 'אמריקאית, ארבע תשובות' },
] as const
export type How = (typeof HOW)[number]['value']

const plain = (n: number) => String(n)

/** המורה כותב סעיף אחד: המילים, הכמויות, ואיך עונים. את התשובה האתר מחשב לבד. */
export function OwnForm(props: {
  kind: Kind
  /** במבחן: ה־g שהמורה קבע לכולם */
  g?: number
  initial?: OwnItem
  /** סעיף המשך של שאלה קודמת */
  part?: boolean
  /** הגרף שבפתיח של השאלה. ממנו קוראים, אלא אם המורה בונה אחר */
  stemGraph?: TaskGraph
  /** סעיפים קודמים שאפשר לקחת מהם את התשובה */
  sources?: { id: string; name: string; value: number }[]
  /** איך הסעיף ייראה, לפני ששומרים */
  preview?: (item: OwnItem) => ReactNode
  saveLabel?: string
  onSave: (item: OwnItem) => void
  onCancel: () => void
}) {
  const { kind, initial, onSave, onCancel, sources = [], stemGraph, preview, saveLabel = 'לשמור' } = props
  const part = initial?.part ?? props.part ?? false
  const [text, setText] = useState(initial?.text ?? '')
  const [source, setSource] = useState(initial?.by === 'law' ? initial.law : kind === 'law' ? '' : kind)
  const law = lawOf(source)
  const [wanted, setWanted] = useState(initial?.by === 'law' ? initial.find : '')
  const find = law && (law.find[wanted] ? wanted : Object.keys(law.find)[0]!)
  const [values, setValues] = useState<Record<string, string>>(() => ({
    [GRAVITY]: plain(props.g ?? G),
    ...(initial?.by === 'law' && Object.fromEntries(Object.entries(initial.values).map(([sign, n]) => [sign, plain(n)]))),
  }))
  const [exercise, setExercise] = useState(initial?.by === 'sum' ? initial.sum : '')
  const [unit, setUnit] = useState(initial?.by === 'sum' ? initial.unit : '')
  const [options, setOptions] = useState<string[]>(initial?.by === 'words' ? initial.options : ['', '', '', ''])
  const [how, setHow] = useState<How>(initial && initial.by !== 'words' && initial.wrong ? 'american' : 'type')
  /** מה שהמורה כתב בעצמו. null כשהאתר ממלא */
  const [typed, setTyped] = useState<string[] | null>(initial && initial.by !== 'words' && initial.wrong ? initial.wrong.map(plain) : null)
  const [id] = useState(newId)
  const [seed, setSeed] = useState(initial?.seed ?? newSeed)
  const [image, setImage] = useState(initial?.image)
  const [extra] = useState(initial?.image !== undefined || (kind !== 'graph' && initial?.graph !== undefined))
  const [uploading, setUploading] = useState(false)
  const [from, setFrom] = useState<Record<string, string>>(initial?.by === 'law' ? (initial.from ?? {}) : {})
  const [drawing, setDrawing] = useState<GraphDraft | null>(
    initial?.graph && !(initial.by === 'graph' && initial.stemGraph) ? draftOf(initial.graph) : kind === 'graph' && !stemGraph ? newGraph() : null,
  )
  /** קוראים מהגרף שבפתיח */
  const shared = kind === 'graph' && !drawing && stemGraph !== undefined
  const [ask, setAsk] = useState<Ask>(initial?.by === 'graph' ? initial.ask : 'value')
  const [t1, setT1] = useState(initial?.by === 'graph' ? plain(initial.t1) : '')
  const [t2, setT2] = useState(initial?.by === 'graph' ? plain(initial.t2) : '')

  const known = law ? law.quantities.filter((q) => q.sign !== find) : []
  /** הסעיף שממנו לוקחים את הכמות, או undefined כשהמורה מקליד אותה */
  const linked = (sign: string) => sources.find((s) => s.id === from[sign])
  const numbers = Object.fromEntries(known.map((q) => [q.sign, linked(q.sign)?.value ?? parseAnswer(values[q.sign] ?? '') ?? NaN]))
  const filled = known.every((q) => !Number.isNaN(numbers[q.sign]))
  const graph = drawing ? graphOf(drawing) : shared ? stemGraph : undefined
  const asks = graph ? asksOf(graph) : []
  const asked = asks.some((a) => a.value === ask) ? ask : 'value'
  const [start, end] = [parseAnswer(t1) ?? NaN, asked === 'value' ? 0 : (parseAnswer(t2) ?? NaN)]
  const read = source === 'graph' && graph ? readGraph(graph, asked, start, end) : null
  const sum: Sum | null = law
    ? filled
      ? solveLaw(law, find!, numbers)
      : null
    : source === 'sum'
      ? calculate(exercise)
      : read && { value: read.value, math: read.math, exercise: false }
  const shownUnit = law ? quantityOf(law, find!).unit : source === 'graph' ? (read?.unit ?? '') : unit.trim()
  const auto = sum ? wrongAnswers(sum.value, Object.values(numbers), seed).map(plain) : ['', '', '']
  const wrong = typed ?? auto
  const parsed = wrong.map(parseAnswer)
  const american = source !== 'words' && how === 'american'

  // המורה רואה את החישוב רץ. בינתיים רק אצל מנהלי האתר
  const manager = usePreview()
  const calculated = sum && `${sum.exercise ? `${sum.math} = ` : ''}${showAnswer(sum.value)}${shownUnit && law ? ` ${shownUnit}` : ''}`
  const solution = read ? read.math : law ? `${find} = ${law.find[find!]} = ${calculated}` : `${calculated}`
  const run = useRunning(manager, sum ? [{ key: 'own', label: 'התשובה', how: [{ text: law ? `${law.name}:` : 'החישוב:', math: solution }] }] : [], Object.values(numbers))

  /** למה עוד אי אפשר להוסיף. null כשהכול מוכן */
  function missing(): string | null {
    const flaw = graph && graphProblem(graph)
    if (flaw) return source === 'graph' && graph.points.length < 2 ? 'ממלאים את נקודות הגרף.' : flaw
    if (source === 'graph') {
      if (Number.isNaN(start) || Number.isNaN(end)) return 'ממלאים באיזה זמן לקרוא, והאתר מחשב את התשובה.'
      if (!read) return asked === 'slope' ? 'שיפוע אפשר לשאול רק על קטע ישר אחד, בתוך הגרף.' : 'הזמנים צריכים להיות בתוך הגרף.'
      return american ? wrongProblem(read.value, parsed) : null
    }
    if (source === 'words') {
      const all = options.map((o) => o.trim())
      if (!text.trim()) return 'צריך לכתוב את השאלה.'
      if (all.some((o) => !o)) return 'צריך למלא את ארבע התשובות.'
      return new Set(all).size < all.length ? 'שתי תשובות זהות.' : null
    }
    if (kind === 'law' && !law) return 'בוחרים נוסחה, ואז ממלאים את הנתונים.'
    if (law && !filled) return 'ממלאים את הכמויות, והאתר מחשב את התשובה.'
    if (law && !sum) return 'עם המספרים האלה אין תוצאה אפשרית. כדאי לבדוק אותם.'
    if (!sum) return exercise.trim() ? 'התרגיל לא שלם, או שאין לו תוצאה.' : 'מקלידים תרגיל, והאתר מחשב את התשובה.'
    if (!text.trim() && !law && !sum.exercise) return 'צריך לכתוב שאלה, או להקליד תרגיל ולא רק מספר.'
    return american ? wrongProblem(sum.value, parsed) : null
  }
  const problem = missing()

  /** הסעיף כמו שהוא יישמר, או null כל עוד משהו חסר */
  function build(): OwnItem | null {
    if (problem !== null) return null
    const base = {
      kind: 'own' as const,
      id: initial?.id ?? id,
      ...(part && { part: true }),
      ...(initial?.stem && { stem: initial.stem }),
      text: text.trim(),
      seed,
      ...(image && { image }),
      ...(graph && { graph }),
    }
    const picked = american ? (parsed as number[]) : null
    if (source === 'words') return { ...base, by: 'words', options: options.map((o) => o.trim()) }
    if (source === 'graph') return { ...base, by: 'graph', graph: graph!, ...(shared && { stemGraph: true }), ask: asked, t1: start, t2: end, wrong: picked }
    if (!law) return { ...base, by: 'sum', sum: exercise, unit: unit.trim(), wrong: picked }
    const links = Object.fromEntries(known.flatMap((q) => (linked(q.sign) ? [[q.sign, from[q.sign]!]] : [])))
    return { ...base, by: 'law', law: law.id, find: find!, values: numbers, ...(Object.keys(links).length > 0 && { from: links }), wrong: picked }
  }
  const built = build()

  const replace = (list: string[], i: number, value: string) => list.map((old, j) => (j === i ? value : old))
  return (
    <section className="card task-form">
      {manager && source !== 'words' && <RunningCalc run={run} />}
      <label>
        {source === 'words' || source === 'sum' ? 'מה השאלה?' : 'מה השאלה? (לא חובה, האתר מנסח לבד)'}
        <textarea
          rows={2}
          maxLength={1000}
          value={text}
          placeholder={source === 'words' ? 'למשל: מה קורה למהירות של הכדור בדרך למעלה?' : 'למשל: באיזו מהירות נסעה המכונית?'}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {kind === 'law' && <Picker label="הנוסחה" value={source} options={LAW_OPTIONS} onChange={setSource} />}
      {law && find && (
        <>
          <Picker
            label="מה התלמידים צריכים למצוא?"
            value={find}
            options={Object.keys(law.find).map((sign) => ({ value: sign, name: quantityOf(law, sign).name }))}
            onChange={setWanted}
          />
          <h3>הנתונים</h3>
          {sources.length > 0 && <p className="muted">נתון יכול להיות התשובה של סעיף קודם. במבחן התלמיד לא רואה אותו, ומי שטעה קודם והמשיך נכון מקבל את הנקודות.</p>}
          {known.map((q) => (
            <div key={q.sign} className="quantity">
              <label htmlFor={`q-${q.sign}`}>
                {q.name} <bdi>({written(q.sign)})</bdi>
              </label>
              <span className="answer">
                {linked(q.sign) ? (
                  <input id={`q-${q.sign}`} dir="ltr" readOnly value={showAnswer(linked(q.sign)!.value)} />
                ) : (
                  <NumberField done="סיום" id={`q-${q.sign}`} value={values[q.sign] ?? ''} onChange={(value) => setValues({ ...values, [q.sign]: value })} />
                )}
                <span dir="ltr">
                  <TextWithUnits text={q.unit} />
                </span>
              </span>
              {sources.length > 0 && (
                <Picker
                  bare
                  label={`מאיפה ${q.name}`}
                  value={linked(q.sign) ? from[q.sign]! : 'typed'}
                  options={[{ value: 'typed', name: 'מספר שאני מקליד' }, ...sources.map((s) => ({ value: s.id, name: s.name }))]}
                  onChange={(id) => setFrom({ ...from, [q.sign]: id })}
                />
              )}
            </div>
          ))}
        </>
      )}
      {source === 'sum' && (
        <>
          <label htmlFor="exercise">התרגיל</label>
          <span className="answer exercise">
            <CalcField id="exercise" value={exercise} onChange={setExercise} />
          </span>
          <label>
            יחידות (לא חובה)
            <input maxLength={20} value={unit} placeholder="למשל: מטר" onChange={(e) => setUnit(e.target.value)} />
          </label>
        </>
      )}
      {source === 'graph' && (
        <>
          {shared ? (
            <>
              <p className="muted">קוראים מהגרף שבפתיח:</p>
              <GraphView graph={stemGraph} />
              <button type="button" className="button small" onClick={() => setDrawing(newGraph())}>
                לבנות גרף אחר לסעיף הזה
              </button>
            </>
          ) : (
            <>
              <GraphForm draft={drawing!} onChange={setDrawing} />
              {stemGraph && (
                <button type="button" className="button small" onClick={() => setDrawing(null)}>
                  לחזור לגרף שבפתיח
                </button>
              )}
            </>
          )}
          <Picker label="מה התלמידים צריכים למצוא?" value={asked} options={asks} onChange={setAsk} />
          <div className="quantity">
            <label htmlFor="ask-t1">{asked === 'value' ? 'באיזה זמן (s)' : 'מהזמן (s)'}</label>
            <NumberField done="סיום" id="ask-t1" value={t1} onChange={setT1} />
          </div>
          {asked !== 'value' && (
            <div className="quantity">
              <label htmlFor="ask-t2">עד הזמן (s)</label>
              <NumberField done="סיום" id="ask-t2" value={t2} onChange={setT2} />
            </div>
          )}
        </>
      )}
      {sum && (
        <div className="computed" aria-live="polite">
          <strong>האתר חישב:</strong>
          <p className="math" dir="ltr">
            {run.ready('own') ? <Formula math={read ? read.math : `${law ? `${find} = ` : ''}${calculated}`} /> : <span className="run-wait">…</span>}
          </p>
          <small>גם תשובה מעוגלת מתקבלת, עד הפרש של 1%.</small>
        </div>
      )}
      {source === 'words' ? (
        <>
          <h3>ארבע התשובות</h3>
          {options.map((option, i) => (
            <label key={i}>
              {i === 0 ? 'התשובה הנכונה' : `תשובה שגויה ${i}`}
              <input maxLength={120} value={option} onChange={(e) => setOptions(replace(options, i, e.target.value))} />
            </label>
          ))}
          <p className="muted">התלמידים יראו אותן בסדר מעורבב.</p>
        </>
      ) : (
        <Picker label="איך עונים?" value={how} options={[...HOW]} onChange={setHow} />
      )}
      {american && sum && (
        <>
          <h3>התשובות השגויות</h3>
          <p className="muted">האתר הציע שלוש. אפשר לשנות כל אחת, והתשובה הנכונה נוספת לבד.</p>
          <div className="wrongs">
            {wrong.map((value, i) => (
              <span key={i} className="answer">
                <label htmlFor={`wrong-${i}`} className="sr">
                  תשובה שגויה {i + 1}
                </label>
                <NumberField done="סיום" id={`wrong-${i}`} value={value} onChange={(next) => setTyped(replace(wrong, i, next))} />
              </span>
            ))}
          </div>
          <button
            type="button"
            className="button small"
            onClick={() => {
              setTyped(null)
              setSeed(newSeed())
            }}
          >
            להציע אחרות
          </button>
        </>
      )}
      {/* תוספות שרוב הסעיפים לא צריכים, ולכן סגורות */}
      <details className="chapter-fold" open={extra}>
        <summary className="row">
          <strong>{source === 'graph' ? 'תמונה או שרטוט' : 'תמונה, שרטוט או גרף'}</strong>
          <small>לא חובה</small>
          <FoldArrow />
        </summary>
        <div className="extras">
          <ImageField image={image} onChange={setImage} onBusy={setUploading} />
          {source !== 'graph' && <OptionalGraph draft={drawing} onChange={setDrawing} />}
        </div>
      </details>
      {built && preview?.(built)}
      {problem && <p className={problemClass(problem)}>{problem}</p>}
      <div className="actions">
        <button type="button" className="button primary" disabled={!built || uploading} onClick={() => built && onSave(built)}>
          {saveLabel}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          ביטול
        </button>
      </div>
    </section>
  )
}
