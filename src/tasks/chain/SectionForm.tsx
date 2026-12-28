import { useMemo, useRef, useState, type ReactNode } from 'react'
import { usePreview } from '../../account/preview'
import { Picker } from '../../play/Picker'
import { groupDigits, showAnswer } from '../../questions/engine'
import { NumberField } from '../../play/NumberField'
import { Landing } from '../running/Landing'
import { RunningCalc } from '../running/RunningCalc'
import { useRunning } from '../running/useRunning'
import { completeOptions, numberAnswer, wrongProblem, WRONG } from '../choices'
import { wrongOptions } from './diagnose'
import { atMoment, drawable, leadText, listable, recapText, solve, whatIfKeys } from './engine'
import { Fields, FrictionNote, textsOf, toNumber, valuesOf } from './StartForm'
import { topicOf } from './topics'
import { graphKind } from './topics/graphs'
import type { Answer, AskDef, Start, State, Step, Topic, WhatIf } from './types'
import { AnswerList, Cards, Live, Main, Num, pointAt, Say, Toggle, useLive } from './ui'
import { FoldArrow } from '../../shared/FoldArrow'

export type StepKind = Step['type']
export const kindTitle: Record<StepKind, string> = { ask: 'שואלים', change: 'משהו משתנה', whatif: 'מה אם' }

/** ״בתחילת הסעיף״ בלי תנועה: שואלים על הרגע עצמו */
const NOW = 'now'
const EMPTY_WORDS = { text: '', options: ['', '', ''], right: 0 }

export function newStep(topic: Topic, type: StepKind): Step {
  const end = topic.ends[0] && { id: topic.ends[0].id, value: topic.ends[0].start ?? 0 }
  if (type === 'whatif') return { type, asks: [], mode: 'type' }
  const change = topic.changes[0]
  return { type, ...(end && { end }), ...(type === 'change' && change && { change: { id: change.id, values: Object.fromEntries(change.fields.map((x) => [x.key, x.start])) } }), asks: [], mode: 'type' }
}

/** בגרף, קטע חדש נגמר בנקודה הבאה שבה הקו נשבר */
export function graphStep(step: Step, start: Start, now: number): Step {
  const next = graphKind(start.topic) && start.points?.find((p) => p.t > now + 1e-9)
  return next ? { ...step, end: { id: 'atTime', value: next.t } } : step
}

/** מה אפשר לעשות בסעיף הזה */
export function kindsFor(topic: Topic, index: number): { value: StepKind; name: string; about: string }[] {
  return [
    { value: 'ask', name: kindTitle.ask, about: topic.ends.length ? 'הכול ממשיך כמו עכשיו, ושואלים על מה שקורה.' : 'שואלים על הנתונים כמו שהם.' },
    ...(topic.changes.length ? [{ value: 'change' as const, name: kindTitle.change, about: 'נתון אחד משתנה, למשל התאוצה, הכוח או החיכוך. ומשם ממשיכים.' }] : []),
    ...(index > 0 || !topic.ends.length ? [{ value: 'whatif' as const, name: kindTitle.whatif, about: 'שאלה על אפשרות אחרת, למשל ״איזו מסה הייתה נותנת את אותה תאוצה?״. הסיפור לא משתנה.' }] : []),
  ]
}

interface AskOption {
  id: string
  name: string
}
const LISTS = 'כמה זמנים באותו קטע'
/** השאלות שאפשר לבחור, לפי נושא */
function askGroups(topic: Topic, moving: boolean, fits: (id: string) => boolean): [string, AskOption[]][] {
  const groups = new Map<string, AskOption[]>()
  const add = (group: string, option: AskOption) => groups.set(group, [...(groups.get(group) ?? []), option])
  for (const ask of topic.asks) if ((moving || !ask.timed) && fits(ask.id)) add(ask.group, { id: ask.id, name: ask.name })
  if (moving) {
    if (drawable(topic)) add('גרף', { id: 'draw', name: 'לבנות את גרף המהירות' })
    for (const ask of listable(topic)) {
      if (!fits(ask.id)) continue
      const name = ask.name.replace(' בסוף', '')
      add(LISTS, { id: `list:${ask.id}`, name: `${name}, בכל אחד מהזמנים` })
      // ״בין 2 ל־4 שניות״ מתאים רק להעתק
      if (/d[xy]$/.test(ask.id)) add(LISTS, { id: `between:${ask.id}`, name: `${name}, בין זמן לזמן` })
    }
  }
  return [...groups]
}
/** זמן שכבר כתוב בסעיף, ולכן אין טעם לשאול עליו */
const isGiven = (id: string, end: string | undefined, first: boolean) => (id === 'dt' && end === 'time') || (id === 't' && (end === 'atTime' || (end === 'time' && first)))
const byTimes = (id: string) => /^(list|between):/.test(id)

/** סעיף אחד: מה משתנה, עד מתי, מה שואלים ואיך עונים. הכול עם תשובה חיה */
export function SectionForm(props: {
  start: Start
  /** הסעיפים שלפניו */
  before: Step[]
  initial: Step
  seed: number
  g: number
  saveLabel: string
  onSave: (step: Step) => void
  onCancel: () => void
}) {
  const { start, before, initial, seed, g, saveLabel, onSave, onCancel } = props
  const topic = topicOf(start.topic)!
  const at = before.length
  const whatif = initial.type === 'whatif'
  const [step, setStep] = useState(initial)
  const set = (more: Partial<Step>) => setStep({ ...step, ...more })
  const [changeTexts, setChangeTexts] = useState(() => textsOf(topic.changes.find((c) => c.id === initial.change?.id)?.fields ?? [], initial.change?.values))
  const [endText, setEndText] = useState(String(initial.end?.value ?? ''))
  const [timesText, setTimesText] = useState(initial.times?.join(', ') ?? '')
  const [valueText, setValueText] = useState(initial.whatif ? String(initial.whatif.value) : '')
  const [wrongTexts, setWrongTexts] = useState<Record<string, string[]>>(() => Object.fromEntries(Object.entries(initial.wrong ?? {}).map(([key, list]) => [key, list.map(String)])))
  const [showWhy, setShowWhy] = useState(false)
  const reason = useRef<HTMLDivElement & HTMLParagraphElement>(null)
  const wordsBox = useRef<HTMLTextAreaElement>(null)

  const earlier = useMemo(() => solve(start, before, g), [start, before, g])
  const prior: State | undefined = earlier.at(-1)?.after
  const solved = useMemo(() => solve(start, [...before, step], g)[at]!, [start, before, step, g, at])
  const words = step.words
  const change = topic.changes.find((c) => c.id === step.change?.id)
  const end = topic.ends.find((e) => e.id === step.end?.id)
  const chosen = step.asks.length > 0 || !!words || !!step.whatif

  // גודל שלא קיים בשאלה, כמו רכיב של וקטור שלא נתון, לא מוצע
  const groups = useMemo(() => {
    const plain: Step = { ...step, words: undefined, times: undefined }
    const base = whatif ? 'whatif' : solve(start, [...before, { ...plain, asks: [] }], g)[at]!.problem
    const fits = (id: string) => !isGiven(id, step.end?.id, at === 0) && (base !== null || !/לא מופיע/.test(solve(start, [...before, { ...plain, asks: [id] }], g)[at]!.problem ?? ''))
    const all = askGroups(topic, !!step.end, fits)
    if (!solved.past) return all
    return all.map(([title, asks]) => [title, asks.filter((a) => atMoment(a.id)).map((a) => ({ ...a, name: a.name.replace(' בסוף', '') }))] as const).filter(([, asks]) => asks.length > 0)
  }, [start, before, g, at, step.end, step.change, !!solved.past])

  function pick(id: string) {
    if (step.asks.includes(id)) return set({ asks: step.asks.filter((a) => a !== id) })
    set({ asks: [...step.asks, id], words: undefined })
  }

  const numbers = solved.answers.filter((a) => !a.words && !a.marks)
  const place = { start, steps: [...before, step], index: at, g }
  const suggested = (answer: Answer) => wrongOptions(place, answer, seed + solved.answers.indexOf(answer))
  const wrongOf = (answer: Answer) => wrongTexts[answer.key]?.map(toNumber) ?? suggested(answer)
  const wrongBad = step.mode === 'choice' && !solved.problem ? numbers.map((a) => (wrongTexts[a.key] ? wrongProblem(a.value, wrongOf(a).map((n) => (Number.isNaN(n) ? null : n))) : null)).find(Boolean) : null

  const empty = !words
    ? null
    : !words.text.trim()
      ? 'כתבו את השאלה.'
      : words.options.filter((o) => o.trim()).length < 2
        ? 'כתבו לפחות שתי תשובות.'
        : !words.options[words.right]?.trim()
          ? 'צריך לסמן איזו תשובה נכונה.'
          : null
  const missing =
    !chosen ? (whatif ? 'בוחרים איזו שאלה זו.' : 'בוחרים לפחות דבר אחד לשאול עליו.')
    : (empty ?? (step.asks.some(byTimes) && !step.times?.length ? 'כתבו באילו זמנים לשאול.' : step.whatif && Number.isNaN(step.whatif.value) ? 'כתבו מספר.' : null))
  const impossible = missing ? (step.asks.length || words || step.whatif ? null : solved.problem) : solved.problem
  const why = missing ?? impossible ?? wrongBad ?? null
  const live = useLive(start, step, solved, g)
  // המורה רואה את החישוב רץ. בינתיים רק אצל מנהלי האתר
  const preview = usePreview()
  const run = useRunning(preview, why && !wrongBad ? [] : solved.answers, [solved, solved.past].flatMap((s) => (s ? [...Object.values(s.before), ...Object.values(s.after), s.dt] : [])))
  const recap = !whatif && at > 0 && prior ? recapText(start, prior) : ''

  /** המורה ראה את האזהרה ורוצה להמשיך: השאלה והתשובות שלו, והאתר לא מחשב */
  function ownAnswers() {
    const asked = step.asks.map((id) => topic.asks.find((ask) => ask.id === id)?.name).filter(Boolean)
    set({ asks: [], whatif: undefined, words: { text: asked.length === 1 ? `${asked[0]!.replace(/ \(.*\)$/, '')}?` : '', options: ['', '', '', ''], right: 0 } })
    requestAnimationFrame(() => pointAt(wordsBox.current))
  }

  function save() {
    if (why) {
      setShowWhy(true)
      // אחרי שההודעה כבר על המסך
      requestAnimationFrame(() => pointAt(reason.current))
      return
    }
    const { wrong: _, times, words: own, note, live: demo, recap: known, other, ...rest } = step
    const wrong = Object.fromEntries(numbers.flatMap((a) => (wrongTexts[a.key] ? [[a.key, wrongOf(a)]] : [])))
    // תשובות ריקות לא נשמרות, והסימון של הנכונה עובר איתה
    const kept = own?.options.map((text, i) => ({ text: text.trim(), i })).filter((o) => o.text)
    // JSON מוריד שדות ריקים, כי Firestore לא מקבל undefined
    const done: Step = {
      ...rest,
      ...(step.asks.some(byTimes) && { times }),
      ...(own && { words: { text: own.text.trim(), options: kept!.map((o) => o.text), right: kept!.findIndex((o) => o.i === own.right) } }),
      ...(note?.trim() && { note: note.trim() }),
      ...(demo && live && { live: true }),
      ...(known && recap && { recap: true }),
      ...(step.mode === 'choice' && other && { other: true }),
      ...(step.mode === 'choice' && Object.keys(wrong).length > 0 && { wrong }),
    }
    onSave(JSON.parse(JSON.stringify(done)) as Step)
  }

  const filled = words && completeOptions(words.options, words.right, Object.values(start.values), seed)
  const written = words?.options.filter((o) => o.trim()).length ?? 0
  const wordsForm = words && (
    <>
      <label>
        השאלה
        <textarea ref={wordsBox} rows={2} maxLength={600} value={words.text} onChange={(e) => set({ words: { ...words, text: e.target.value } })} />
      </label>
      <p className="muted">כתבו כמה תשובות שרוצים, וסמנו בעיגול את הנכונה.</p>
      {words.options.map((option, i) => (
        <div key={i} className="option-row">
          <input type="radio" name="right" aria-label={`תשובה ${i + 1} היא הנכונה`} checked={words.right === i} onChange={() => set({ words: { ...words, right: i } })} />
          <input aria-label={`תשובה ${i + 1}`} value={option} maxLength={200} placeholder={`תשובה ${i + 1}`} onChange={(e) => set({ words: { ...words, options: words.options.map((x, j) => (j === i ? e.target.value : x)) } })} />
        </div>
      ))}
      {words.options.length < 8 && (
        <button type="button" className="button small" onClick={() => set({ words: { ...words, options: [...words.options, ''] } })}>
          + עוד תשובה
        </button>
      )}
      {filled ? (
        <button type="button" className="button small" onClick={() => set({ words: { ...words, ...filled } })}>
          שהאתר ישלים תשובות שגויות
        </button>
      ) : (
        written <= WRONG && !numberAnswer(words.options[words.right] ?? '') && <p className="muted">כשהתשובה הנכונה היא מספר (למשל 25 m), האתר יכול להשלים את התשובות השגויות.</p>
      )}
    </>
  )

  return (
    <>
      {preview && <RunningCalc run={run} />}
      {prior && !whatif && !solved.past && recapText(start, prior) && (
        <p className="now-state">
          בתחילת הסעיף: <Say text={recapText(start, prior).replace(/^ידוע כי /, '')} />
        </p>
      )}

      {step.type === 'change' && (
        <section className="card task-form">
          <h2>מה משתנה?</h2>
          <Picker
            label="השינוי"
            value={step.change?.id ?? ''}
            options={topic.changes.map((c) => ({ value: c.id, name: c.name(start.names) }))}
            onChange={(id) => {
              const next = topic.changes.find((c) => c.id === id)!
              const texts = textsOf(next.fields)
              setChangeTexts(texts)
              set({ change: { id, values: valuesOf(next.fields, texts) } })
            }}
          />
          {change && (
            <>
              <Fields
                prefix="change"
                fields={change.fields}
                texts={changeTexts}
                onText={(key, text) => {
                  const texts = { ...changeTexts, [key]: text }
                  setChangeTexts(texts)
                  set({ change: { id: change.id, values: valuesOf(change.fields, texts) } })
                }}
              />
              <FrictionNote values={step.change!.values} />
            </>
          )}
        </section>
      )}

      {!whatif && topic.ends.length > 0 && (
        <section className="card task-form">
          <h2>מתי הקטע מסתיים?</h2>
          <Picker
            label="הקטע מסתיים"
            value={step.end?.id ?? NOW}
            options={[...topic.ends.map((e) => ({ value: e.id, name: e.name, group: e.group })), { value: NOW, name: 'בלי קטע, שואלים על הרגע הזה', group: 'בלי תנועה' }]}
            onChange={(id) => {
              const next = topic.ends.find((e) => e.id === id)
              if (!next) return set({ end: undefined, asks: step.asks.filter((a) => topic.asks.some((ask) => ask.id === a && !ask.timed)) })
              const text = end?.unit === next.unit && endText ? endText : String(next.start ?? '')
              setEndText(text)
              set({ end: { id, value: next.unit ? toNumber(text) : 0 }, asks: step.asks.filter((a) => !isGiven(a, id, at === 0)) })
            }}
          />
          {solved.past ? (
            <p className="muted">הרגע הזה כבר עבר, ולכן רק שואלים עליו. הסעיף הבא ימשיך מאיפה שהסיפור נמצא עכשיו.</p>
          ) : (
            !solved.stays && step.type === 'ask' && at > 0 && <p className="muted">לשאלה על רגע שכבר עבר בוחרים ״בזמן מסוים״, וכותבים את השנייה.</p>
          )}
          {solved.stays && <p className="muted">הגוף נשאר במנוחה ולא מגיע לסוף הקטע. אפשר לשמור, והשאלה תהיה על הרגע הזה.</p>}
          {end?.unit && (
            <Num
              id="end"
              label="המספר"
              unit={end.unit}
              text={endText}
              onText={(text) => {
                setEndText(text)
                set({ end: { id: end.id, value: toNumber(text) } })
              }}
            />
          )}
        </section>
      )}

      {whatif ? (
        <WhatIfForm start={start} before={before} g={g} topic={topic} step={step} set={set} text={valueText} setText={setValueText} wordsForm={wordsForm} />
      ) : (
        <section className="card task-form">
          <h2>מה שואלים?</h2>
          <p className="muted">אפשר לבחור כמה. כולן יהיו בסעיף הזה, והניקוד מתחלק ביניהן שווה בשווה.</p>
          {groups.map(([title, asks]) => (
            <Group key={title} title={title} folded={title === LISTS || asks.length > 7} open={asks.some((a) => step.asks.includes(a.id))}>
              {asks.map((a) => (
                <button key={a.id} type="button" className="button small" aria-pressed={step.asks.includes(a.id)} onClick={() => pick(a.id)}>
                  {a.name}
                </button>
              ))}
            </Group>
          ))}
          {step.asks.some(byTimes) && (
            <label>
              באילו שניות מתחילת הקטע? (עם פסיק ביניהן)
              <input
                inputMode="decimal"
                dir="ltr"
                value={timesText}
                placeholder="2, 4, 6"
                onChange={(e) => {
                  setTimesText(e.target.value)
                  set({ times: e.target.value.split(/[,\s]+/).filter(Boolean).map(Number).filter((n) => n > 0) })
                }}
              />
            </label>
          )}
          <Group title="שאלה במילים">
            <button type="button" className="button small" aria-pressed={!!words} onClick={() => set(words ? { words: undefined } : { words: EMPTY_WORDS, asks: [] })}>
              שאלה משלי, עם תשובות שאני כותב
            </button>
          </Group>
          {wordsForm}
        </section>
      )}

      {(numbers.length > 0 || !chosen) && !impossible && !words && (
        <section className="card task-form">
          <h2>איך התלמיד עונה?</h2>
          <Cards
            value={step.mode}
            options={[
              { value: 'type' as const, name: 'מקליד מספר', about: 'האתר בודק לבד.' },
              { value: 'choice' as const, name: 'בוחר מתוך תשובות', about: 'האתר מציע תשובות שגויות, לפי טעויות נפוצות.' },
            ]}
            onPick={(mode) => set({ mode })}
          />
          {step.mode === 'choice' && (
            <>
              {numbers.map((a) => (
                <div key={a.key} className="wrong-row">
                  <p>
                    <Say text={a.label} />: <b className="is-right"><Say text={`${showAnswer(a.value)}${a.unit === '°' ? '°' : a.unit ? ` ${a.unit}` : ''}`} /> ✓</b>
                  </p>
                  {wrongTexts[a.key] ? (
                    <>
                      <div className="wrongs">
                        {wrongTexts[a.key]!.map((text, i) => (
                          <span key={i}>
                            <label className="sr" htmlFor={`wrong-${a.key}-${i}`}>
                              תשובה שגויה {i + 1}
                            </label>
                            <NumberField done="סיום" id={`wrong-${a.key}-${i}`} value={text} onChange={(next) => setWrongTexts({ ...wrongTexts, [a.key]: wrongTexts[a.key]!.map((old, j) => (j === i ? next : old)) })} />
                          </span>
                        ))}
                      </div>
                      <button type="button" className="button quiet small" onClick={() => setWrongTexts(Object.fromEntries(Object.entries(wrongTexts).filter(([key]) => key !== a.key)))}>
                        לחזור להצעות של האתר
                      </button>
                    </>
                  ) : (
                    <p className="muted">
                      השגויות: <Say text={suggested(a).map((n) => groupDigits(showAnswer(n))).join(' , ')} />{' '}
                      <button type="button" className="button quiet small" onClick={() => setWrongTexts({ ...wrongTexts, [a.key]: suggested(a).map((n) => showAnswer(n).replaceAll(',', '')) })}>
                        לשנות אותן
                      </button>
                    </p>
                  )}
                </div>
              ))}
              {wrongBad && <p className="feedback wrong">{wrongBad}</p>}
              <Toggle label="להוסיף ״אחר״" on={!!step.other} set={(other) => set({ other })} off="התלמיד חייב לבחור אחת מהתשובות." onText="מי שקיבל תוצאה אחרת מקליד אותה. האתר בודק כמה היא קרובה, ומראה לכם למה היא כנראה יצאה." />
            </>
          )}
        </section>
      )}

      {!whatif && (
        <section className="card task-form">
          <h2>תוספות</h2>
          {recap && (
            <>
              <Toggle label="להתחיל ב״ידוע כי...״" on={!!step.recap} set={(on) => set({ recap: on })} off="התלמיד ממשיך מהמספרים שהוא עצמו קיבל." onText="לפני הסעיף התלמיד מקבל את הערכים הנכונים עד כאן:" />
              {step.recap && (
                <p className="as-student">
                  <Say text={recap} />
                </p>
              )}
            </>
          )}
          {(live || step.live) && (
            <>
              <Toggle label="להוסיף הדגמה חיה" on={!!step.live} set={(on) => set({ live: on })} off="הסעיף בלי הדגמה." onText={live ? 'מעל השאלה התלמיד רואה את המקרה זז, בלי מספרים שמגלים את התשובה.' : 'במצב הזה אין מה להראות, ולכן התלמיד לא יראה הדגמה.'} />
              {step.live && <Live start={start} step={step} solved={solved} g={g} />}
            </>
          )}
          <label>
            משפט נוסף לפני השאלה (לא חובה)
            <textarea rows={2} maxLength={400} value={step.note ?? ''} placeholder="למשל: התעלמו מהתנגדות האוויר." onChange={(e) => set({ note: e.target.value })} />
          </label>
        </section>
      )}

      {/* כשמשהו לא ייתכן אין קופסה ירוקה, כדי שלא ייראה שהכול בסדר */}
      {impossible ? (
        <div ref={reason} className={solved.missing ? 'feedback wrong' : 'feedback hint'} role="alert">
          <strong>{solved.missing ? 'חסר נתון, ולכן אי אפשר לשמור.' : 'שימו לב, זה לא הגיוני:'}</strong>
          <br />
          <Say text={impossible} />
          {!solved.missing && (
            <>
              <p>אפשר לשנות את הסעיף, או להמשיך בכל זאת. האתר לא יכול לחשב כאן תשובות, ולכן תכתבו אותן בעצמכם.</p>
              <button type="button" className="button" onClick={ownAnswers}>
                להמשיך ולכתוב תשובות בעצמי
              </button>
            </>
          )}
        </div>
      ) : missing ? (
        <p ref={reason} className={showWhy ? 'feedback wrong' : 'muted'} role="status">
          {missing}
        </p>
      ) : (
        <>
          {solved.warn && (
            <p className="feedback hint" role="status">
              <strong>שימו לב, זה לא הגיוני:</strong> <Say text={solved.warn} />
              <br />
              אפשר לשמור בכל זאת, עם התשובות שכתבתם. התלמיד לא רואה את האזהרה, וגם לא את סוף הקטע שבחרתם. אם הוא חשוב, כתבו אותו בשאלה.
            </p>
          )}
          <section className="computed" aria-live="polite" aria-busy={preview && run.running}>
            <strong>{words ? 'כך זה ייראה' : 'התשובות, כפי שהאתר חישב'}</strong>
            <SectionText step={step} lead={leadText(start, step, solved, at)} answers={solved.answers} />
            <AnswerList answers={solved.answers} show={preview ? (a) => <Landing answer={a} ready={run.ready(a.key)} /> : undefined} />
            {preview && run.any && !run.running && (
              <button type="button" className="button small run-again" onClick={run.again}>
                להריץ את החישוב שוב
              </button>
            )}
          </section>
          {wrongBad && (
            <p ref={reason} className="feedback wrong" role="alert">
              {wrongBad}
            </p>
          )}
        </>
      )}
      <Main
        label={solved.warn ? 'לשמור בכל זאת' : saveLabel}
        onClick={save}
        second={
          <button type="button" className="button quiet wide" onClick={onCancel}>
            ביטול
          </button>
        }
      />
    </>
  )
}

/** מה כתוב בסעיף, כמו שהתלמיד קורא אותו */
export function SectionText({ step, lead, answers }: { step: Step; lead: string; answers: Answer[] }) {
  const graph = answers.some((a) => a.graphAt !== undefined)
  const asks = answers.filter((a) => a.graphAt === undefined)
  return (
    <>
      {(lead || step.note) && (
        <p>
          <Say text={lead} /> {step.note && <Say own text={step.note} />}
        </p>
      )}
      {asks.map((a) => (
        <p key={a.key}>{a.key === 'words' ? <Say own text={a.ask} /> : <Say text={a.ask} />}</p>
      ))}
      {graph && <p>בנו את גרף המהירות כתלות בזמן, מתחילת התנועה ועד סוף התנועה שתוארה.</p>}
    </>
  )
}

function Group({ title, folded, open, children }: { title: string; folded?: boolean; open?: boolean; children: ReactNode }) {
  const chips = <div className="chips">{children}</div>
  if (folded)
    return (
      <details className="ask-group" open={open || undefined}>
        <summary>{title}<FoldArrow /></summary>
        {chips}
      </details>
    )
  return (
    <div className="ask-group" role="group" aria-label={title}>
      <h3>{title}</h3>
      {chips}
    </div>
  )
}

const HOWS: { value: WhatIf['how'] | 'words'; name: string; about: string }[] = [
  { value: 'find', name: 'איזה נתון ייתן תוצאה מסוימת?', about: 'למשל: מה צריכה להיות המסה כדי שהתאוצה תהיה 2?' },
  { value: 'set', name: 'מה היה קורה אילו נתון היה אחר?', about: 'למשל: אילו המסה הייתה 10, מה הייתה התאוצה?' },
  { value: 'times', name: 'פי כמה התוצאה משתנה?', about: 'למשל: אילו המהירות הייתה גדולה פי 2, פי כמה היה גדל ההעתק?' },
  { value: 'words', name: 'שאלה משלי', about: 'אתם כותבים את השאלה ואת התשובות לבחירה.' },
]

function WhatIfForm(props: { start: Start; before: Step[]; g: number; topic: Topic; step: Step; set: (more: Partial<Step>) => void; text: string; setText: (text: string) => void; wordsForm: ReactNode }) {
  const { start, before, g, topic, step, set, text, setText, wordsForm } = props
  // ״מה אם״ מתייחס לסעיף האחרון שיש בו קטע, או לנתוני ההתחלה
  const at = before.findLastIndex((s) => s.type !== 'whatif')
  const base = useMemo(() => solve(start, before, g)[at]?.before ?? { ...topic.begin(start) }, [start, before, g, at])
  const keys = whatIfKeys(topic, base)
  const moving = !!before[at]?.end
  const asks = topic.asks.filter((ask) => (moving || !ask.timed) && !ask.marks && !ask.words)
  const w = step.whatif
  const field = keys.find((k) => k.key === w?.key)
  const ask = asks.find((a) => a.id === w?.ask)
  const update = (more: Partial<WhatIf>) => w && set({ whatif: { ...w, ...more } })
  const unitOf = (a: AskDef | undefined) => (typeof a?.unit === 'string' ? a.unit : '')
  function choose(how: WhatIf['how'] | 'words') {
    if (how === 'words') return set({ whatif: undefined, words: step.words ?? EMPTY_WORDS })
    const value = how === 'times' ? '2' : ''
    setText(value)
    set({ words: undefined, whatif: { how, key: w?.key ?? keys[0]?.key ?? '', value: toNumber(value), ask: w?.ask ?? ['a', 'v', 'x'].find((id) => asks.some((a) => a.id === id)) ?? asks[0]?.id ?? '' } })
  }
  const askPicker = <Picker label={w?.how === 'find' ? 'איזו תוצאה רוצים לקבל?' : 'על מה שואלים?'} value={w?.ask ?? ''} options={asks.map((a) => ({ value: a.id, name: a.name, group: a.group }))} onChange={(id) => update({ ask: id })} />
  const keyPicker = <Picker label={w?.how === 'find' ? 'איזה נתון התלמיד מחפש?' : 'איזה נתון היה אחר?'} value={w?.key ?? ''} options={keys.map((k) => ({ value: k.key, name: k.name }))} onChange={(key) => update({ key })} />
  return (
    <section className="card task-form">
      <h2>איזו שאלה?</h2>
      <Cards value={step.words ? 'words' : w?.how} options={HOWS} onPick={choose} />
      {wordsForm}
      {w && (
        <>
          {w.how === 'find' ? askPicker : keyPicker}
          <Num
            id="whatif"
            label={w.how === 'find' ? 'הערך שרוצים לקבל' : w.how === 'times' ? 'גדול פי כמה? (0.5: קטן פי 2)' : 'הערך האחר'}
            unit={w.how === 'find' ? unitOf(ask) : w.how === 'set' ? field?.field.unit : ''}
            text={text}
            onText={(next) => {
              setText(next)
              update({ value: toNumber(next) })
            }}
          />
          {w.how === 'find' ? keyPicker : askPicker}
        </>
      )}
    </section>
  )
}
