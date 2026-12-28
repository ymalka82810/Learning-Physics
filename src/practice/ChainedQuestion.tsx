import { useMemo, useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { FoundContext, isQuantity } from '../calculator/found'
import { shotFor } from '../../content/clips'
import { useFilm } from '../engine/film/useFilm'
import { SceneView } from '../engine/SceneView'
import { siteHelp } from '../help/help'
import { HelpButton } from '../help/HelpButton'
import { InquiryForm } from '../messages/InquiryForm'
import { G } from '../physics/dynamics'
import { Warning } from '../shared/Confirm'
import { useLeaveWarning } from '../shared/leaveGuard'
import { partLetter, sectionQuestion, sectionShare } from '../story/story'
import { useInExercise } from '../study/activity'
import { givensOf } from '../tasks/chain/engine'
import { Say } from '../tasks/chain/ui'
import { said } from '../shared/notation'
import { verdictOf, type Verdict } from '../tasks/marking'
import { AnswerFields, Feedback, useTyped } from '../tasks/Section'
import { sectionText, slotLabel, slotsOf, type Slot } from '../tasks/slots'
import '../tasks/tasks.css'
import './question.css'
import { chainItems, history } from './past'
import { Formulas } from './LessonPage'
import { MenuIcon, QuestionMenu } from './QuestionMenu'
import { isHalf, NEW_ATTEMPT, TRIES, type Attempt, type Outcome } from './round'
import type { SectionedProps } from './SectionedQuestion'
import { SoFar } from './SoFar'
import { FoldArrow } from '../shared/FoldArrow'

/** מה קרה לתשובה אחת בסעיף */
interface Result {
  value: number
  verdict: Verdict
  /** התשובה התקבלה והשדה ננעל */
  right: boolean
  /** 1 כשנפתרה לבד, חצי אחרי רמז או טעות, 0 כשלא נפתרה בשני ניסיונות */
  points: number
}

/**
 * שאלה מתגלגלת במפה ובתרגול: כל סעיף ממשיך מהמקום שבו הקודם נגמר, ויכולות להיות בו כמה תשובות שנבדקות יחד.
 * תשובה נכונה ננעלת, ומתקנים רק את השאר. הסעיפים והתשובות נשמרים תשובה אחר תשובה, לפי mission.sections.parts.
 */
export function ChainedQuestion(props: SectionedProps) {
  const { mission, from, seed, skins, onPlace, onSection, onFinish, endOnLoss, step, stakes, after, leaving } = props
  useInExercise()
  const { parts } = mission.sections!
  const { subtopic } = findSubtopic(mission.subtopicId)!
  // ממשיכים מתחילת הסעיף שבו עצרו. מקום שנשמר כשהשאלה הייתה בנויה אחרת כבר לא מתאים, ומתחילים מההתחלה
  const at = props.start?.sections.length ?? 0
  const start = at < parts.length && parts[at]!.section !== parts[at - 1]?.section ? props.start : undefined
  const [outcomes, setOutcomes] = useState<Outcome[]>(start?.sections ?? [])
  const [index, setIndex] = useState(start ? parts[at]!.section! : 0)
  const [attempt, setAttempt] = useState<Attempt>(start?.attempt ?? NEW_ATTEMPT)
  const [results, setResults] = useState<Record<string, Result>>({})
  const [typed, set] = useTyped({})
  const [done, setDone] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [formula, setFormula] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [asking, setAsking] = useState<'hint' | 'solution' | null>(null)
  const [stepped, setStepped] = useState(false)
  const film = useFilm(skins)

  const first = parts.findIndex((p) => p.section === index)
  const question = useMemo(() => sectionQuestion(mission, first, seed), [mission, first, seed])
  const { chain, items } = useMemo(() => chainItems(mission, question.numbers), [mission, JSON.stringify(question.numbers)])
  const count = chain.steps.length
  const slots = slotsOf(items, index)
  const past = useMemo(() => history(mission, first, seed), [mission, first, seed, question])
  const last = index === count - 1
  const lost = attempt.wrong.length >= TRIES

  // למחשבון: התוצאות של הסעיפים שכבר נגמרו, שהתשובות שלהם כבר נחשפו
  const found = past.flatMap((section) => {
    const i = parts[section.at]!.section!
    return slotsOf(items, i).flatMap((slot) => (slot.marks || !isQuantity(slot.choices) ? [] : [{ letter: section.letter, name: slot.label, value: slot.value, unit: slot.unit }]))
  })
  const started = outcomes.length > 0
  const under = !(done && last) && (started || isHalf(attempt) || Object.keys(results).length > 0)
  useLeaveWarning(under ? leaving(started) : null)

  function change(next: Attempt) {
    setAttempt(next)
    onPlace({ sections: outcomes, attempt: next })
  }

  function check() {
    const open = slots.filter((s) => !results[s.id]?.right)
    if (open.some((s) => typed.answers[s.id] === undefined)) return setNotice(slots.length > 1 ? 'חסרה תשובה. ענו על כל השאלות בסעיף, ואז בדקו.' : 'עוד לא עניתם.')
    const mine = Object.fromEntries(slots.map((s) => [s.id, typed.answers[s.id]!]))
    // לחיצה כפולה על אותה טעות לא מבזבזת ניסיון
    if (open.every((s) => results[s.id] && results[s.id]!.value === mine[s.id])) return setNotice('אלה אותן תשובות. תקנו את מה שמסומן ובדקו שוב.')
    // רק הסימן שונה והשאלה לא קבעה כיוון: מסבירים, ולא סופרים ניסיון
    for (const slot of open) {
      const verdict = verdictOf(items, slot, mine, {})!
      if (verdict.kind === 'sign') return setNotice(`${slots.length > 1 ? `${slot.label}: ` : ''}${said(verdict.student)} תקנו ובדקו שוב.`)
    }
    setNotice(null)
    const next = { ...results }
    for (const slot of open) {
      const verdict = verdictOf(items, slot, mine, {})!
      const right = verdict.points === 1
      next[slot.id] = { verdict, right, value: mine[slot.id]!, points: right && !lost ? (isHalf(attempt) ? 0.5 : 1) : 0 }
    }
    setResults(next)
    const wrong = open.filter((s) => !next[s.id]!.right)
    play(wrong.length ? wrong : open, mine, !wrong.length)
    if (!wrong.length) return complete(next, attempt)
    if (lost) return
    const tried = { ...attempt, wrong: [...attempt.wrong, mine[wrong[0]!.id]!] }
    if (tried.wrong.length >= TRIES && endOnLoss) {
      setAttempt(tried)
      return complete(next, tried)
    }
    change(tried)
  }

  /** סרטון אחד לכל בדיקה: של התשובה הראשונה שיש מה להראות עליה, ושגויה לפני נכונה */
  function play(checked: Slot[], mine: Record<string, number>, correct: boolean) {
    const asked = checked.map((slot) => ({ slot, question: sectionQuestion(mission, first + slots.indexOf(slot), seed) }))
    const chosen = asked.find((a) => shotFor(a.question)) ?? asked[0]
    if (!chosen) return
    const value = mine[chosen.slot.id]!
    film.show(chosen.question, value, correct, false, slotLabel(chosen.slot, value))
  }

  function complete(final: Record<string, Result>, tried: Attempt, shown = false) {
    const own = slots.map((s): Outcome => {
      const r = final[s.id]
      return { won: !!r?.right && r.points > 0, points: r?.points ?? 0, value: r?.value ?? null, hint: tried.hint }
    })
    const all = [...outcomes, ...own]
    setOutcomes(all)
    setDone(true)
    setNotice(null)
    const { won, value = null } = own.at(-1)!
    if (!last) {
      onPlace({ sections: all, attempt: NEW_ATTEMPT })
      return onSection?.(index, { value, correct: own.every((o) => o.won), half: isHalf(tried), shown })
    }
    const questions = parts.map((_, i) => sectionQuestion(mission, i, seed))
    onFinish({
      question: questions.at(-1)!,
      value,
      correct: won,
      shown,
      hintUsed: tried.hint,
      share: sectionShare(mission, all.map((o) => o.points)),
      outcomes: all,
      solved: all.filter((o) => o.won).length,
      parts: all.map((o, i) => ({ value: o.value ?? null, expected: questions[i]!.answer, correct: o.won, hint: o.hint ?? false })),
    })
  }

  function onward() {
    setIndex(index + 1)
    setAttempt(NEW_ATTEMPT)
    setResults({})
    setDone(false)
    setFormula(false)
    window.scrollTo(0, 0)
  }

  const show = () => complete(results, attempt, true)
  const openHint = () => change({ ...attempt, hint: true })
  const right = (slot: Slot) => !!results[slot.id]?.right
  const letter = partLetter(mission.templateId, first)

  return (
    <>
      <details className="chapter-fold" key={index} open={index === 0}>
        <summary className="row">
          <strong>הסיפור והנתונים</strong>
          <small>לחיצה פותחת וסוגרת</small>
          <FoldArrow />
        </summary>
        <div className="extras">
          <p className="ask">
            <Say text={chain.start.story} />
          </p>
          <ul className="known">
            {givensOf(chain.start, G, chain.steps).map((text) => (
              <li key={text}>
                <Say text={text} />
              </li>
            ))}
          </ul>
        </div>
      </details>
      <div className="round">
        <small>
          סעיף {letter} מתוך {count} סעיפים. {outcomes.length > 0 && `${outcomes.filter((o) => o.won).length} מתוך ${outcomes.length} תשובות נכונות.`}
        </small>
        <span className="meter">
          <i style={{ width: `${((index + (done ? 1 : 0)) / count) * 100}%` }} />
        </span>
      </div>
      <SoFar past={past} />
      {step && !stepped && step.index === index ? (
        step.render(() => {
          setStepped(true)
          window.scrollTo(0, 0)
        })
      ) : (
        <article className="question section">
          {sectionText(items, index).map((text) => (
            <p key={text} className="ask">
              <Say text={text} />
            </p>
          ))}
          {!done && (
            <QuestionMenu>
              {!attempt.hint && (
                <button type="button" className="button small" onClick={() => (stakes && !isHalf(attempt) ? setAsking('hint') : openHint())}>
                  <MenuIcon name="hint" />
                  רמז
                </button>
              )}
              {/* הפתרון מסיים את הסעיף, ולכן הוא מוצע רק אחרי רמז או טעות */}
              {isHalf(attempt) && (
                <button type="button" className="button small" onClick={() => (stakes && !lost ? setAsking('solution') : show())}>
                  <MenuIcon name="solution" />
                  פתרון מלא
                </button>
              )}
              <button type="button" className="button small" onClick={() => setFormula(!formula)} aria-expanded={formula}>
                <MenuIcon name="formula" />
                נוסחה
              </button>
              <HelpButton question={siteHelp(from, mission.subtopicId, question, first)} menu />
            </QuestionMenu>
          )}
          {question.scene && (
            <div ref={film.figure}>
              <SceneView key={index} scene={question.scene} revealed={done} skins={skins} />
            </div>
          )}
          {film.screen}
          <FoundContext.Provider value={found}>
            <AnswerFields
              items={items}
              at={index}
              typed={typed}
              set={set}
              locked={(slot) => done || right(slot)}
              after={(slot) => {
                const result = results[slot.id]
                if (!result && !done) return null
                // תשובה ששונתה מאז הבדיקה כבר לא מסומנת כשגויה
                if (!done && !result!.right && typed.answers[slot.id] !== result!.value) return null
                return <Feedback slot={slot} value={result?.value} verdict={result?.verdict} points={result?.right ? 1 : 0} open={done} />
              }}
            />
          </FoundContext.Provider>
          {attempt.hint && !done && (
            <p className="feedback hint">
              רמז: <Say text={chain.hints[index]!} />
            </p>
          )}
          <div aria-live="polite">{notice && <p className="feedback wrong">{notice}</p>}</div>
          {!done && (
            <div className="actions">
              {/* בלי זה המקלדת נסגרת לפני הלחיצה, הציור חוזר, והכפתור זז מתחת לאצבע */}
              <button
                type="button"
                className="button primary"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
                  check()
                }}
              >
                לבדוק
              </button>
            </div>
          )}
          {formula && !done && <Formulas subtopic={subtopic} />}
          {done && (last ? after : (
            <div className="actions">
              <button type="button" className="button primary" onClick={onward}>
                לסעיף הבא
              </button>
            </div>
          ))}
          {done && <HelpButton question={siteHelp(from, mission.subtopicId, question, first)} />}
          <button type="button" className="button quiet small" onClick={() => setReporting(!reporting)} aria-expanded={reporting}>
            יש טעות בשאלה?
          </button>
          {reporting && (
            <InquiryForm
              types={['mistake', 'physics', 'bug']}
              question={{ templateId: question.templateId, seed: question.seed, numbers: question.numbers, text: question.text, expected: question.answer, given: typed.answers[slots[0]!.id] ?? null }}
            />
          )}
        </article>
      )}
      {asking && stakes && !done && (
        <Warning
          title={asking === 'hint' ? 'לפתוח רמז?' : 'לראות את הפתרון?'}
          action={asking === 'hint' ? 'לפתוח רמז' : 'לראות את הפתרון'}
          onConfirm={async () => (asking === 'hint' ? openHint() : show())}
          onClose={() => setAsking(null)}
        >
          {stakes[asking].map((line) => (
            <p key={line}>{line}</p>
          ))}
        </Warning>
      )}
    </>
  )
}
