import { doc, getDoc } from 'firebase/firestore'
import { useMemo, useState, type ReactNode } from 'react'
import { bonuses } from '../../content/understanding/bonus'
import { findSubtopic } from '../../content/topics'
import { useSession } from '../account/session'
import { useLoaded } from '../admin/useLoaded'
import { chatRoute, isTeacher, messagePath, type ChatPlace, type Message } from '../chat/chat'
import { SceneView } from '../engine/SceneView'
import { Celebration } from '../game/Celebration'
import { activeSkins } from '../game/rules'
import { Loading } from '../nerdy/Loading'
import { withG } from '../physics/dynamics'
import { QuestionCard } from '../practice/QuestionCard'
import { Ask, Words } from '../practice/Words'
import { partLetter } from '../story/story'
import { NEW_ATTEMPT } from '../practice/round'
import { Formula } from '../questions/Formula'
import { underG } from '../questions/engine'
import type { Question, Subtopic } from '../questions/types'
import { db } from '../shared/firebase'
import { PageHead } from '../shared/PageHead'
import { dayOf, storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'
import { useTasks } from '../tasks/data'
import { loadPaper } from '../tasks/examData'
import { answersOpen, examState, itemsFor } from '../tasks/exams'
import { scoreOf, solutionOpen } from '../tasks/grade'
import { chainOf, sectionText, slotQuestion, slotsOf } from '../tasks/slots'
import { Say, StoryView } from '../tasks/chain/ui'
import { PartContext } from '../tasks/PartContext'
import { hideLinked } from '../tasks/parts'
import { TaskImage } from '../tasks/TaskImage'
import { questionOf, type Item, type Task } from '../tasks/tasks'
import { extraOf } from '../understanding/logic'
import { Quiz } from '../understanding/Quiz'
import { allUnderstanding } from '../understanding/subtopic'
import { useAnswer } from '../understanding/useAnswer'
import { helpTitle, openSite, waitingSite, type ConceptHelp, type ItemHelp, type SiteHelp, type Waiting } from './help'
import './help.css'
import '../practice/practice.css'

type HelpMessage = Extract<Message, { kind: 'question' }>

const denied = (e: unknown) => {
  if ((e as { code?: string }).code === 'permission-denied') return null
  throw e
}

/** שאלה שנפתחה מקישור עזרה. נפתחת רק למי ששייך לכיתה, וגם כללי האבטחה דורשים את זה. */
export function HelpPage({ place, messageId }: { place: ChatPlace; messageId: string }) {
  const session = useSession()
  const member = isTeacher(session, place.classId) || session.profile.classId === place.classId
  const { data, error } = useLoaded(async () => {
    if (!member) return { message: null }
    const found = await getDoc(doc(db, messagePath(place, messageId))).catch(denied)
    const message = found?.exists() ? ({ ...found.data(), id: found.id } as Message) : null
    return { message: message?.kind === 'question' ? (message as HelpMessage) : null }
  })
  const message = data?.message
  return (
    <>
      <PageHead came to={member ? chatRoute(place) : ''} place="הצ'אט" note={message ? `קישור עזרה מ${message.uid === session.user.uid ? 'כם' : `את ${message.name}`}` : undefined} title={message ? helpTitle(message.question) : 'קישור עזרה'} />
      {error && <p className="feedback wrong">{error}</p>}
      {!data && !error && <Loading />}
      {data && !message && <p>אי אפשר לפתוח את הקישור. הוא נפתח רק למי שנמצא בכיתה שבה נשלח, וייתכן שההודעה נמחקה.</p>}
      {message && (
        <>
          {message.text && (
            <p className="help-note" dir="auto">
              {message.text}
            </p>
          )}
          <Asked place={place} message={message} />
        </>
      )}
    </>
  )
}

const Missing = () => <p>השאלה הזאת כבר לא קיימת באתר.</p>

function Asked({ place, message: { question: q } }: { place: ChatPlace; message: HelpMessage }) {
  const back = (
    <div className="actions">
      <a className="button primary" href={`#/${chatRoute(place)}`}>
        לענות בצ'אט
      </a>
    </div>
  )
  if (q.from === 'concept') return <Concept q={q} place={place} />
  if ('at' in q) return <FromClass q={q} classId={place.classId} back={back} />
  return <FromSite q={q} back={back} />
}

function FromSite({ q, back }: { q: SiteHelp; back: ReactNode }) {
  const { user, profile, role } = useSession()
  const plan = useStudyPlan()
  const [part, setPart] = useState(q.part)
  const opened = useMemo(() => openSite(q, part), [q, part])
  if (plan === undefined) return <Loading />
  if (!opened) return <Missing />
  const { question, subtopic, intro, known, sceneOpen, parts, otherG } = opened
  const viewer = { uid: user.uid, profile, day: dayOf(), story: storyShown(plan) }
  const waiting = role ? null : waitingSite(q, viewer, part)
  // סעיף שעוד מחכה לא נפתח גם מכאן
  const open = Array.from({ length: parts }, (_, i) => i).filter((i) => i === q.part || role || !waitingSite(q, viewer, i))
  return (
    <>
      {intro && <Ask question={question} text={intro} />}
      {open.length > 1 && (
        <div className="actions" role="group" aria-label="הסעיפים של השאלה">
          {open.map((i) => (
            <button key={i} type="button" className="button small" aria-pressed={i === part} onClick={() => setPart(i)}>
              סעיף {partLetter(q.templateId, i, true)}
            </button>
          ))}
        </div>
      )}
      {/* מה שנמצא קודם הוא תשובה של סעיף קודם */}
      {!waiting && known.length > 0 && (
        <section className="card">
          <strong>מה כבר מצאנו</strong>
          <ul className="found">
            {known.map((step) => (
              <li key={step.letter}>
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
      {otherG && (
        <p className="feedback hint">
          בשאלה הזאת מחשבים עם <bdi>g = {q.g}</bdi>, כמו אצל מי ששלח אותה.
        </p>
      )}
      <Shown key={part} question={question} subtopic={subtopic} sceneOpen={sceneOpen} waiting={waiting} back={back} />
    </>
  )
}

/** שאלה מתוך מטלה או מבחן של הכיתה. נקראת מהם, ולכן אפשר לפתוח אותה רק כל עוד הם קיימים */
function FromClass({ q, classId, back }: { q: ItemHelp; classId: string; back: ReactNode }) {
  const { role } = useSession()
  const mine = useTasks()
  const { data, error } = useLoaded(async () => {
    if (q.from === 'exam') {
      const paper = await loadPaper(classId, q.id).catch(denied)
      return { items: paper && itemsFor(paper, { version: q.version }), task: null }
    }
    const found = await getDoc(doc(db, 'classes', classId, 'tasks', q.id))
    const task = found.exists() ? ({ id: found.id, ...found.data() } as Task) : null
    return { items: task?.items ?? [], task }
  })
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data || mine === undefined) return <Loading />
  // את שאלות המבחן קורא רק מי שכבר התחיל אותו
  if (!data.items) return <p>השאלה היא ממבחן שלא עשיתם, ולכן אי אפשר לפתוח אותה.</p>
  const item = data.items[q.at]
  if (!item) return <p>השאלה לא נמצאה. ייתכן שהמורה מחק את {q.from === 'exam' ? 'המבחן' : 'המטלה'}.</p>

  const now = Date.now()
  let waiting: Waiting | null = null
  // הפתרון של שאלה ממטלה נפתח רק למי שקיבל עליה את מלוא הניקוד, או אחרי המועד
  if (!role && q.from === 'task' && !solutionOpen(data.task!, mine?.work[q.id], now) && scoreOf(data.task!, mine?.work[q.id], q.at) !== 1)
    waiting = { where: 'במטלה', path: `tasks/${q.id}` }
  if (!role && q.from === 'exam') {
    const exam = mine?.exams.find((e) => e.id === q.id)
    const sheet = mine?.sheets[q.id]
    if (!exam || !answersOpen(exam, now) || !sheet || examState(exam, sheet, now) !== 'done') waiting = { where: 'במבחן', path: `tasks/exam-${q.id}` }
  }
  return <ClassItem q={q} items={data.items} item={item} waiting={waiting} back={back} />
}

function ClassItem({ q, items, item, waiting, back }: { q: ItemHelp; items: Item[]; item: Item; waiting: Waiting | null; back: ReactNode }) {
  const hidden = waiting !== null
  const slots = useMemo(() => (item.kind === 'chain' ? withG(q.g, () => slotsOf(items, q.at)) : []), [items, item, q])
  const [chosen, setChosen] = useState(0)
  const slot = slots[chosen]
  const question = useMemo(() => {
    const build = () => (slot ? slotQuestion(items, slot) : hidden ? hideLinked(items, q.at) : questionOf(item))
    return withG(q.g, build) && underG(q.g, () => build()!)
  }, [items, item, q, hidden, slot])
  if (item.kind === 'chain' && (hidden || !question)) {
    const chain = chainOf(items, q.at)
    if (!chain) return <Missing />
    // לא מראים את ״ידוע כי״ של שאלה שעוד מחכה, כי יש בו תשובות של סעיפים קודמים
    return (
      <article className="question">
        <StoryView start={chain.start} g={chain.g} steps={chain.steps} />
        {[...sectionText(items, q.at), ...slots.map((s) => s.ask)].filter(Boolean).map((text) => (
          <p key={text} className="ask">
            <Say text={text} />
          </p>
        ))}
        {waiting && <Waits waiting={waiting} />}
        {back}
      </article>
    )
  }
  if (!question) return <Missing />
  return (
    <>
      <PartContext items={items} at={q.at} />
      {slots.length > 1 && (
        <div className="actions" role="group" aria-label="מה ששאלו בסעיף">
          {slots.map((s, i) => (
            <button key={s.id} type="button" className="button small" aria-pressed={i === chosen} onClick={() => setChosen(i)}>
              <Say text={s.label} />
            </button>
          ))}
        </div>
      )}
      <Shown key={slot?.id} question={question} subtopic={item.kind === 'site' ? findSubtopic(item.subtopicId)?.subtopic : undefined} waiting={waiting} back={back} />
    </>
  )
}

/** למה הפתרון עוד סגור, ולאן ללכת כדי לענות */
function Waits({ waiting }: { waiting: Waiting }) {
  return (
    <>
      <p className="feedback hint">השאלה הזאת, עם אותם מספרים, עוד מחכה לכם {waiting.where}. אפשר לקרוא אותה ולעזור, והפתרון ייפתח כאן אחרי שתסיימו אותה שם.</p>
      {waiting.path && (
        <p>
          <a className="button small" href={`#/${waiting.path}`}>
            לענות עליה {waiting.where}
          </a>
        </p>
      )}
    </>
  )
}

/** השאלה עצמה: אפשר לפתור אותה ולראות את הפתרון, בלי נקודות. מי שעוד צריך לענות עליה רק קורא אותה. */
function Shown(props: { question: Question; subtopic?: Subtopic; sceneOpen?: { asking: boolean; done: boolean }; waiting: Waiting | null; back: ReactNode }) {
  const { question, subtopic, sceneOpen, waiting, back } = props
  const { profile } = useSession()
  const skins = useMemo(() => activeSkins(profile), [profile])
  const [attempt, setAttempt] = useState(NEW_ATTEMPT)
  if (!waiting)
    return (
      <QuestionCard
        question={question}
        subtopic={subtopic}
        skins={skins}
        attempt={attempt}
        onAttempt={setAttempt}
        onFinish={() => {}}
        sceneOpen={sceneOpen}
        openSolution
        guest
        after={back}
      />
    )
  return (
    <article className="question">
      <Ask question={question} />
      {question.image && <TaskImage id={question.image} />}
      {question.math && (
        <p className="math given" dir="ltr">
          {question.math.map((math) => (
            <Formula key={math} math={math} />
          ))}
        </p>
      )}
      {question.scene && <SceneView scene={question.scene} revealed={sceneOpen?.asking ?? false} skins={skins} />}
      {question.choices && (
        <ul>
          {question.choices.map((c) => (
            <li key={c.value}>
              <bdi>{c.label}</bdi> {question.unit}
            </li>
          ))}
        </ul>
      )}
      <Waits waiting={waiting} />
      {back}
    </article>
  )
}

/** שאלת הבנה. מי שעוד לא ענה עליה עונה כאן כמו בתרגול, עם הנקודות שלה */
function Concept({ q, place }: { q: ConceptHelp; place: ChatPlace }) {
  const { user, profile, role } = useSession()
  const skins = useMemo(() => activeSkins(profile), [profile])
  const { answer, saveError, party, closeParty } = useAnswer()
  const practiced = allUnderstanding.find((i) => i.id === q.id)
  const item = practiced ?? bonuses.flatMap((b) => b.items).find((i) => i.id === q.id)
  const [counts] = useState(() => !role && practiced !== undefined && extraOf(profile.progress).extra?.[q.id] === undefined)
  if (!item) return <Missing />
  return (
    <>
      {saveError && (
        <p className="feedback wrong" role="alert">
          {saveError}
        </p>
      )}
      <Quiz
        items={[item]}
        noHelp
        single={() => (location.hash = `#/${chatRoute(place)}`)}
        singleLabel="לענות בצ'אט"
        storageKey={`${counts ? 'understand' : 'help'}/${user.uid}/${item.id}`}
        skins={skins}
        onAnswer={counts ? answer : () => {}}
      />
      {party && <Celebration title="כל הכבוד!" {...party} closeLabel="להמשיך" onClose={closeParty} />}
    </>
  )
}
