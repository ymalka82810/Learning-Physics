import { useMemo, useState } from 'react'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { useLoaded } from '../admin/useLoaded'
import { SceneView } from '../engine/SceneView'
import type { Skins } from '../engine/vehicles'
import { withFeat } from '../game/feats'
import { activeSkins } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { checkAnswer } from '../questions/engine'
import { itemHelp, siteHelp } from '../help/help'
import { HelpButton } from '../help/HelpButton'
import { said } from '../shared/notation'
import { Formula } from '../questions/Formula'
import { newSeed } from '../questions/random'
import type { Question } from '../questions/types'
import { dayOf, isStudied, showDay } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { PageHead } from '../shared/PageHead'
import { labelOf } from '../tasks/tasks'
import { useTasks } from '../tasks/data'
import { EXTRA_KEY } from '../understanding/logic'
import { saveProgress } from './save'
import { loadMyAnswers } from './history'
import './practice.css'
import { QuestionCard, Solution } from './QuestionCard'
import { partLetter } from '../story/story'
import { allMistakes, rebuild, sectionContext, type Mistake } from './review'
import { NEW_ATTEMPT, type Attempt } from './round'
import { Ask, Words } from './Words'
import { FoldArrow } from '../shared/FoldArrow'

/** כמה תשובות אחורה מחפשים טעויות */
const ANSWERS = 150
/** כמה טעויות מציגים */
const SHOWN = 30

/** השאלות שלא הצליחו: מה נשאל, מה ענו, למה זה לא נכון, ואיך פותרים */
export function MistakesPage() {
  const { user, profile } = useSession()
  const mine = useTasks()
  const { data, error } = useLoaded(() => loadMyAnswers(user.uid, ANSWERS))
  const skins = useMemo(() => activeSkins(profile), [profile])
  const [open, setOpen] = useState<string | null>(null)
  const list = data && mine !== undefined ? allMistakes(data, mine?.tasks ?? [], mine?.work ?? {}).slice(0, SHOWN) : null
  return (
    <>
      <PageHead to="practice" place="תרגול" title="הטעויות שלי" />
      {error && <p className="feedback wrong">{error}</p>}
      {!list && !error && <Loading />}
      {list?.length === 0 && <p className="ask">אין כאן טעויות. שאלה שלא תצליחו תופיע כאן, עם מה שעניתם והפתרון.</p>}
      {list && list.length > 0 && (
        <>
          <p className="muted">מהחדשה לישנה. פותחים טעות כדי לראות אותה.</p>
          <ul className="list">
            {list.map((m) => (
              <li key={m.key}>
                <button className="row plain-row" aria-expanded={open === m.key} onClick={() => setOpen(open === m.key ? null : m.key)}>
                  <span>
                    <strong>{m.title}</strong>
                    <small>
                      {showDay(dayOf(new Date(m.at)))}
                      {m.part !== undefined && `, סעיף ${partLetter(m.question.templateId, m.part, true)}`}
                    </small>
                  </span>
                  <FoldArrow open={open === m.key} />
                </button>
                {open === m.key && <One mistake={m} skins={skins} />}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

/** הפתיח של השאלה ומה שנמצא לפני הסעיף */
function Context({ context, question }: { context: ReturnType<typeof sectionContext>; question: Question }) {
  return (
    <>
      <Ask question={question} text={context.intro} />
      {context.known.length > 0 && (
        <section className="card">
          <strong>מה כבר מצאנו</strong>
          <ul className="found">
            {context.known.map((step) => (
              <li key={step.at}>
                {step.letter}. <Words question={question} text={step.text} />{' '}
                {step.math && (
                  <span className="math" dir="ltr">
                    <Formula math={step.math} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

/** למה מה שענו לא נכון, כשאפשר לזהות את הטעות */
function why(question: Question, given: number | null) {
  if (given === null) return 'לא עניתם על השאלה. עברו על הפתרון, ואז נסו לבד.'
  if (question.choices) return 'בחרתם תשובה אחרת. השוו אותה לפתרון.'
  const verdict = checkAnswer(question, given)
  if (verdict.correct) return 'לפי ההגדרות של היום התשובה הזאת מתקבלת.'
  return verdict.explain ?? 'זו לא אחת הטעויות הנפוצות. השוו את הדרך שלכם לפתרון, שלב אחר שלב, ומצאו את השלב הראשון שבו היא שונה.'
}

function One({ mistake, skins }: { mistake: Mistake; skins: Skins }) {
  const { question, given, subtopicId, part, task } = mistake
  const [again, setAgain] = useState<number | null>(null)
  const [solved, setSolved] = useState(false)
  const plan = useStudyPlan()
  const context = useMemo(() => (part === undefined ? null : sectionContext(question.templateId, question.seed, part)), [question, part])
  return (
    <div className="mistake">
      {context && <Context context={context} question={question} />}
      <Ask question={question} />
      {question.math && (
        <p className="math given" dir="ltr">
          {question.math.map((math) => (
            <Formula key={math} math={math} />
          ))}
        </p>
      )}
      {question.scene && <SceneView scene={question.scene} revealed skins={skins} />}
      {given !== null && (
        <p className="feedback wrong">
          עניתם: <bdi>{labelOf(question, given)}</bdi>
        </p>
      )}
      <p className="feedback hint">{said(why(question, given))}</p>
      <Solution question={question} />
      <HelpButton question={task ? itemHelp('task', task.id, task.at) : siteHelp(part === undefined ? 'single' : 'practice', subtopicId!, question, part)} />
      {/* מאותו סוג, במספרים אחרים. שאלה של מורה היא תמיד אותה שאלה, ולכן אין לה */}
      {subtopicId && again === null && (
        <button className="button primary" onClick={() => setAgain(newSeed())}>
          לנסות שאלה דומה
        </button>
      )}
      {subtopicId && again !== null && <Again key={again} mistake={mistake} seed={again} skins={skins} counts={!solved} onSolved={() => setSolved(true)} onNext={() => setAgain(newSeed())} />}
      {subtopicId && plan !== undefined && isStudied(plan, subtopicId, dayOf()) && (
        <p>
          <a className="button small" href={`#/practice/${subtopicId}/learn`}>
            להסבר ולתרגול בנושא
          </a>
        </p>
      )}
    </div>
  )
}

/** תרגול בלי נקודות. מי שמצליח מתקדם בהישג ״פעולה ותגובה״, פעם אחת לכל טעות שנפתחה */
function Again({ mistake, seed, skins, counts, onSolved, onNext }: { mistake: Mistake; seed: number; skins: Skins; counts: boolean; onSolved: () => void; onNext: () => void }) {
  const { user, profile } = useSession()
  const { subtopicId, question, part } = mistake
  const { subtopic } = findSubtopic(subtopicId!)!
  const [attempt, setAttempt] = useState<Attempt>(NEW_ATTEMPT)
  const [done, setDone] = useState(false)
  const fresh = useMemo(() => rebuild(subtopicId!, question.templateId, seed, part ?? null), [subtopicId, question, seed, part])
  const context = useMemo(() => (part === undefined ? null : sectionContext(question.templateId, seed, part)), [question, seed, part])
  if (!fresh) return null
  return (
    <section className="card">
      <p className="muted">אותו סוג שאלה, מספרים אחרים. בלי נקודות.</p>
      {context && <Context context={context} question={question} />}
      <QuestionCard
        question={fresh}
        subtopic={subtopic}
        skins={skins}
        attempt={attempt}
        onAttempt={setAttempt}
        onFinish={({ correct, half, units }) => {
          setDone(true)
          if (!correct || !counts) return
          const feats = withFeat(profile.progress, { outcomes: [{ won: true, points: half ? 0.5 : 1, hint: attempt.hint, units }], again: true })
          if (feats) saveProgress(user.uid, EXTRA_KEY, feats).catch((e) => console.warn('feats', e))
          onSolved()
        }}
        sceneOpen={context?.sceneOpen}
        help={siteHelp(part === undefined ? 'single' : 'practice', subtopicId!, fresh, part)}
        guest
        after={
          done && (
            <button className="button" onClick={onNext}>
              עוד אחת
            </button>
          )
        }
      />
    </section>
  )
}
