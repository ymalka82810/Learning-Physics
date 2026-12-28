import { Empty, Framed } from '../shared/Framed'
import { useEffect, useState } from 'react'
import { usePreview } from '../account/preview'
import { useSession } from '../account/session'
import { SolutionView } from './Solution'
import { lastSeen } from '../admin/activityText'
import type { ClassInfo, Student } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { seenAt } from '../chat/unread'
import { Loading } from '../nerdy/Loading'
import { dayOf } from '../study/plan'
import { Confirm, Warning } from '../shared/Confirm'
import { errorText } from '../shared/errors'
import { PageHead } from '../shared/PageHead'
import { go } from '../shared/router'
import { deleteTask, loadClassTasks, markMissesSeen, markWork, missesKey, updateTask, useMisses } from './data'
import { isClosed, showDue } from './deadline'
import { ExamReport, ExamsList } from './ExamTeacher'
import { answeredCount, givenLabel, gradeOf, isAsking, missesOf, rightCount, rulesOf, scoreOf, slotScore, verdictNow } from './grade'
import { verdictOf } from './marking'
import { Requests, StudentAnswers } from './Report'
import { slotLabel, slotsOf, type Slot } from './slots'
import { Say } from './chain/ui'
import { SectionForm } from './chain/SectionForm'
import { StartForm } from './chain/StartForm'
import type { ChainItem } from './chain/types'
import { G } from '../physics/dynamics'
import { Grades } from './Grades'
import { insights } from './makeInsights'
import { Overview, QuestionStats } from './Insights'
import { Builder, StartBuilding } from './Builder'
import { emptyDraft, orderProblem, saveDraft } from './draft'
import { ItemText } from './ItemText'
import { OwnForm } from './OwnForm'
import { describe, groupsOf, isPart, numberOf, placeName, relink, sourcesBefore, stemOf } from './parts'
import { helpOff, isDone, isOpened, type Item, type LawItem, type Miss, type OwnItem, type Task, type Work } from './tasks'
import './tasks.css'
import { FoldArrow } from '../shared/FoldArrow'

/** המטלות, המבחנים והציונים של כיתה, למורה. item הוא החלק בכתובת אחרי הכיתה */
export function TasksTab({ info, item, path }: { info: ClassInfo; item?: string; path: string[] }) {
  if (item === 'new') return <Builder key="task" info={info} path={path} />
  if (item === 'exam-new') return <Builder key="exam" info={info} path={path} exam />
  if (item?.startsWith('exam-')) return <ExamReport info={info} examId={item.slice(5)} />
  if (item && item !== 'exams' && item !== 'grades') return <Given info={info} taskId={item} />
  return item === 'exams' ? <ExamsList info={info} /> : item === 'grades' ? <Grades info={info} /> : <Given info={info} />
}

function Given({ info, taskId }: { info: ClassInfo; taskId?: string }) {
  const { data, error, refresh } = useLoaded(() => loadClassTasks(info.id))
  const work = useMisses().work[info.id] ?? {}
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  const { tasks, students } = data
  if (taskId) {
    const task = tasks.find((t) => t.id === taskId)
    if (task) return <TaskReport info={info} task={task} students={students} work={work} onSaved={refresh} />
    return (
      <>
        <PageHead to={`tasks/class/${info.id}`} place="כל המטלות" title="המטלה לא נמצאה" />
      </>
    )
  }
  return (
    <>
      <StartBuilding info={info} />
      <Requests classId={info.id} tasks={tasks} students={students} work={work} />
      <Misses info={info} tasks={tasks} students={students} work={work} />
      {tasks.length === 0 ? (
        <Empty picture="apple">עוד לא ניתנו מטלות ל{info.name}.</Empty>
      ) : (
        <>
          <Framed>
          <h2>המטלות שניתנו</h2>
          <ul className="list cards">
            {tasks.map((t) => (
              <li key={t.id}>
                <a className="row" href={`#/tasks/class/${info.id}/${t.id}`}>
                  <span>
                    <strong>{t.title}</strong>
                    <small>
                      {describe(t.items)}
                      {!isOpened(t, Date.now()) && `, תופיע אצל התלמידים ${showDue(t.opens!.toDate())}`}
                      {t.due && `, ${isClosed(t, Date.now()) ? 'נסגרה' : 'פתוחה עד'} ${showDue(t.due.toDate())}`}
                    </small>
                  </span>
                  <small>
                    סיימו {students.filter((s) => isDone(t, work[s.uid]?.[t.id])).length} מתוך {students.length}
                  </small>
                </a>
              </li>
            ))}
          </ul>
          </Framed>
        </>
      )}
    </>
  )
}

/** כמה טעויות מוצגות ברשימה */
const SHOWN = 30

/** ההודעות למורה: כל תשובה שלא התאימה לחישוב, מהחדשה לישנה. */
function Misses({ info, tasks, students, work }: { info: ClassInfo; tasks: Task[]; students: Student[]; work: Record<string, Record<string, Work>> }) {
  const { user, profile } = useSession()
  // מה שהיה חדש בכניסה נשאר מסומן עד שיוצאים
  const [seenBefore] = useState(() => seenAt(profile.chatSeen, missesKey(info.id)))
  const all = students
    .flatMap((student) => tasks.flatMap((task) => (work[student.uid]?.[task.id]?.misses ?? []).map((miss) => ({ student, task, miss }))))
    .sort((a, b) => b.miss.at - a.miss.at)
  // גם טעויות במטלה שנמחקה, כדי שלא יישאר מספר שאי אפשר להעלים
  const latest = Math.max(0, ...Object.values(work).flatMap((tasks) => Object.values(tasks).flatMap((w) => [...w.misses.map((m) => m.at), ...(isAsking(w) && w.askedAt ? [w.askedAt] : [])])))
  useEffect(() => {
    if (latest > seenBefore) markMissesSeen(user.uid, info.id).catch((e) => console.warn('misses', e))
  }, [latest, seenBefore, user.uid, info.id])
  if (all.length === 0) return null
  const fresh = all.filter((m) => m.miss.at > seenBefore).length
  return (
    <details className="misses" open={fresh > 0}>
      <summary className="row">
        <strong>תשובות לא נכונות</strong>
        <small>{fresh > 0 ? fresh === 1 ? 'אחת חדשה' : `${fresh} חדשות` : all.length}</small>
        <FoldArrow />
      </summary>
      <ul>
        {all.slice(0, SHOWN).map(({ student, task, miss }) => (
          <li key={`${student.uid}/${task.id}/${miss.question}/${miss.key}/${miss.at}`} data-fresh={miss.at > seenBefore || undefined}>
            <a className="row" href={`#/tasks/class/${info.id}/${task.id}`}>
              <span>
                <strong>{student.name}</strong>
                <small>
                  {task.title}, {placeName(task.items, miss.question)}
                </small>
              </span>
              <MissText task={task} miss={miss} work={work[student.uid]?.[task.id]} />
            </a>
          </li>
        ))}
      </ul>
    </details>
  )
}

const slotOf = (task: Task, miss: Miss) => slotsOf(task.items, miss.question).find((slot) => slot.key === (miss.key ?? ''))
/** בשאלות ישנות עם תשובות במילים המקום ברשימה מתייחס לרשימה שלפני התיקון */
const missLabel = (task: Task, slot: Slot, miss: Miss) => (slot.key ? slotLabel(slot, miss.value) : givenLabel(task.items[slot.at]!, miss.value, miss.at))

function MissText({ task, miss, work }: { task: Task; miss: Miss; work?: Work }) {
  const slot = slotOf(task, miss)
  if (!slot) return null
  const verdict = verdictOf(task.items, slot, { ...work?.answers, [slot.id]: miss.value }, rulesOf(task), miss.at)
  return (
    <span className="miss-text">
      <span className="wrong">
        נענה: <Say own text={missLabel(task, slot, miss)} />
      </span>
      <small>
        הנכון: <Say own text={slotLabel(slot, slot.value)} />
      </small>
      {verdict && verdict.kind !== 'unknown' && verdict.kind !== 'right' && (
        <small>
          <Say text={verdict.teacher} />
        </small>
      )}
    </span>
  )
}

function TaskReport(props: { info: ClassInfo; task: Task; students: Student[]; work: Record<string, Record<string, Work>>; onSaved: () => Promise<void> }) {
  const preview = usePreview()
  const { info, task, students, work, onSaved } = props
  const closed = isClosed(task, Date.now())
  const found = insights(
    students.map((s) => {
      const mine = work[s.uid]?.[task.id]
      return {
        name: s.name,
        grade: closed || isDone(task, mine) ? gradeOf(task, mine) : null,
        answers: task.items.map((_, i) => ({
          score: scoreOf(task, mine, i),
          wrong: mine?.misses.flatMap((m) => {
            const slot = m.question === i && slotOf(task, m)
            return slot ? [`${slot.label && slot.key !== 'words' ? `${slot.label}: ` : ''}${missLabel(task, slot, m)}`] : []
          }) ?? [],
        })),
      }
    }),
    task.items.length,
  )
  const [fixing, setFixing] = useState(false)

  /** מעתיק את המטלה לטיוטה חדשה, בלי מועד */
  function copy() {
    const items = task.items.map((item) => {
      if (item.kind === 'site') return item
      const { fixed: _, was: __, ...rest } = item as OwnItem
      return rest as Item
    })
    saveDraft(false, { ...emptyDraft(false), title: task.title, items: relink(items), noHints: task.noHints, noFormulas: task.noFormulas, carried: task.carried, tolerance: task.tolerance ?? 1, askFirst: task.askFirst })
    go(`tasks/class/${info.id}/new`)
  }

  return (
    <>
      <PageHead to={`tasks/class/${info.id}`} place="כל המטלות" title={task.title} />
      <p className="muted">
        ניתנה: {lastSeen(task.createdAt)}
        {!isOpened(task, Date.now()) && `. תופיע אצל התלמידים: ${showDue(task.opens!.toDate())}`}
        {task.due && `. ${closed ? 'נסגרה' : 'פתוחה עד'}: ${showDue(task.due.toDate())}`}
        {helpOff(task) && `. ${helpOff(task)}`}
        {task.askFirst && '. תיקון רק באישור שלכם'}
      </p>
      <div className="actions">
        <button className="button small" aria-expanded={fixing} onClick={() => setFixing(!fixing)}>
          לתקן או להאריך
        </button>
        <button className="button small" onClick={copy}>
          לשכפל
        </button>
      </div>
      {fixing && <Fix info={info} task={task} onSaved={onSaved} />}
      <Requests classId={info.id} tasks={[task]} students={students} work={work} />
      <Overview found={found} total={students.length} numberOf={(i) => numberOf(task.items, i)} />
      <h2>התלמידים</h2>
      {students.length === 0 && <p className="muted">עוד לא הצטרפו תלמידים ל{info.name}.</p>}
      <div className="list">
        {students.map((s) => {
          const mine = work[s.uid]?.[task.id]
          if (!mine)
            return (
              <div key={s.uid} className="chapter-fold row">
                <strong>{s.name}</strong>
                <small>{closed ? 'לא הוגשה, ציון 0' : 'עוד אין תשובות'}</small>
              </div>
            )
          const done = isDone(task, mine)
          return (
            <details key={s.uid} className="chapter-fold">
              <summary className="row">
                <strong>{s.name}</strong>
                <small>
                  {done || closed ? `ציון ${gradeOf(task, mine)}, ` : 'באמצע, '}
                  {(mine.rounds?.length ?? 0) > 1 && 'תוקנה, '}
                  {done ? `${rightCount(task, mine)} מתוך ${task.items.length} נכונות` : `נענו ${answeredCount(task, mine)} מתוך ${task.items.length}`}
                </small>
                <FoldArrow />
              </summary>
              <div className="extras">
                {(mine.rounds?.length ?? 0) > 1 && (
                  <p>
                    הציון השתפר: <bdi dir="rtl">{mine.rounds!.map((r) => `${r.grade} (${showDue(new Date(r.at))})`).join(' ← ')}</bdi>
                  </p>
                )}
                {preview && <SolutionView of={{ classId: info.id, kind: 'task', work: task.id, uid: s.uid }} student={s.name} />}
                <StudentAnswers
                  note={preview ? (i) => mine.notes?.[i] : undefined}
                  items={task.items}
                  check={(slot) => {
                    const points = slotScore(task, mine, slot)
                    const misses = missesOf(mine, slot)
                    const last = misses.at(-1)
                    // במטלות מלפני שנשמרו תשובות יש רק הטעויות, ותשובה נכונה היא הערך הנכון
                    const value = mine.answers?.[slot.id] ?? (points === undefined ? undefined : points > 0 ? slot.value : (last?.value ?? NaN))
                    const verdict = value === undefined || Number.isNaN(value) ? undefined : verdictNow(task, mine, slot, { ...mine.answers, [slot.id]: value })
                    return { value, points, verdict, byHand: mine.marks?.[slot.id] !== undefined, earlier: misses.filter((m) => m.value !== value).map((m) => missLabel(task, slot, m)) }
                  }}
                  onMark={(slot, points) => markWork(info.id, s.uid, task.id, slot.id, points)}
                />
              </div>
            </details>
          )
        })}
      </div>
      <h2>השאלות</h2>
      <ol className="list">
        {task.items.map((_, i) => (
          <li key={i} className="topic">
            <ItemText items={task.items} at={i} />
            <QuestionStats found={found.questions[i]!} />
          </li>
        ))}
      </ol>
      <Confirm
        label="למחוק את המטלה"
        className="button delete"
        title="למחוק את המטלה?"
        action="כן, למחוק"
        onConfirm={async () => {
          await deleteTask(info.id, task.id)
          go(`tasks/class/${info.id}`)
        }}
      >
        <p>היא תיעלם אצל כל תלמידי {info.name}, ולא תראו יותר את התשובות שלהם בה.</p>
        <p>הציונים בה יוסרו מטבלת הציונים, והממוצע של התלמידים ישתנה. אי אפשר לשחזר.</p>
      </Confirm>
    </>
  )
}

/** תיקון אחרי השליחה: שם, מועד, ושאלות שהמורה כתב */
function Fix({ info, task, onSaved }: { info: ClassInfo; task: Task; onSaved: () => Promise<void> }) {
  const old = task.due?.toDate()
  const [title, setTitle] = useState(task.title)
  const [day, setDay] = useState(old ? dayOf(old) : '')
  const [time, setTime] = useState(old ? old.toTimeString().slice(0, 5) : '20:00')
  const [editing, setEditing] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  /** תיקון שאלה שמחכה לאישור */
  const [pending, setPending] = useState<{ i: number; item: OwnItem | ChainItem } | null>(null)
  /** ההתחלה של שאלה בסעיפים, לפי המקום של הסעיף הראשון */
  const [starting, setStarting] = useState<number | null>(null)

  async function save(change: Parameters<typeof updateTask>[2]) {
    setMessage(null)
    try {
      await updateTask(info.id, task.id, change)
      await onSaved()
      setMessage('נשמר.')
    } catch (e) {
      setMessage(`לא נשמר. ${errorText(e) ?? ''}`)
    }
  }

  function saveDetails() {
    const due = day ? new Date(`${day}T${time || '23:59'}`) : null
    const moved = due?.getTime() !== old?.getTime()
    if (moved && due && due.getTime() <= Date.now()) return setMessage('מועד חדש צריך להיות בעתיד.')
    const problem = moved && orderProblem(task.opens?.toDate() ?? null, due)
    if (problem) return setMessage(problem)
    void save({ title: title.trim() || task.title, ...(moved && { due }) })
  }

  function saveItem(i: number, item: OwnItem | ChainItem) {
    if (item.kind === 'chain') {
      setEditing(null)
      setStarting(null)
      const group = groupsOf(task.items).find((g) => g.includes(i))!
      // כל סעיף ממשיך מהקודמים, ולכן התיקון חל על כל השאלה
      return void save({ items: task.items.map((other, j) => (group.includes(j) ? { ...((j === i ? item : other) as ChainItem), fixed: Date.now() } : other)) })
    }
    const before = task.items[i] as OwnItem
    // מעבר בין תשובות במילים לחישוב משנה את משמעות התשובות הישנות, ולכן לא בודקים אותן מחדש
    const same = (before.by === 'words') === (item.by === 'words')
    const fixed: OwnItem = { ...item, ...(same && { fixed: Date.now() }), ...(same && before.by === 'words' && { was: before.options }) }
    setEditing(null)
    // סעיף שהנתונים שלו השתנו בגלל התיקון נחשב מתוקן גם הוא
    const items = relink(task.items.map((other, j) => (j === i ? fixed : other))).map((next, j) =>
      j !== i && next.kind === 'own' && next.by === 'law' && JSON.stringify(next.values) !== JSON.stringify((task.items[j] as LawItem).values) ? { ...next, fixed: Date.now() } : next,
    )
    void save({ items })
  }

  const sameKind = (i: number, item: OwnItem | ChainItem) => item.kind === 'chain' || ((task.items[i] as OwnItem).by === 'words') === (item.by === 'words')

  return (
    <section className="card task-form">
      {pending && (
        <Warning
          title="לשמור את התיקון?"
          action="כן, לשמור"
          onConfirm={async () => saveItem(pending.i, pending.item)}
          onClose={() => setPending(null)}
        >
          <p>{placeName(task.items, pending.i)} תשתנה מיד אצל כל התלמידים.</p>
          <p>{sameKind(pending.i, pending.item) ? 'מה שנענה יקבל את השאלה אם הוא נכון לפי התיקון. ציון לא יורד בגלל תיקון.' : 'שיניתם את סוג התשובה, ולכן תשובות שכבר ניתנו לא ייבדקו מחדש.'}</p>
        </Warning>
      )}
      <label>
        שם המטלה
        <input maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="due">
        <label>
          להגיש עד
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <label>
          בשעה
          <input type="time" disabled={!day} value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      </div>
      <Confirm label="לשמור את השם והמועד" className="button primary" title="לשנות את המטלה?" action="כן, לשנות" onConfirm={async () => saveDetails()}>
        <p>התלמידים יראו מיד את השם והמועד החדשים. התשובות שלהם נשמרות.</p>
        <p>אם הקדמתם את המועד, מי שלא יספיק יקבל ציון רק על מה שענה. אם האחרתם או ביטלתם אותו, המטלה תיפתח שוב למי שלא סיים.</p>
      </Confirm>
      {message && <p role="status">{message}</p>}
      {task.items.some((i) => i.kind !== 'site') && (
        <>
          <h3>תיקון שאלה שכתבתם</h3>
          <p className="muted">מי שנפסל ומה שענה נכון אחרי התיקון יקבל את השאלה. ציון לא יורד בגלל תיקון.</p>
        </>
      )}
      {task.items.map((item, i) =>
        item.kind === 'chain' ? (
          <FixChain key={i} items={task.items} at={i} open={editing === i ? 'section' : starting === i ? 'start' : null} onOpen={(what) => (setEditing(what === 'section' ? i : null), setStarting(what === 'start' ? i : null))} onSave={(next) => setPending({ i, item: next })} />
        ) : item.kind !== 'own' ? null : editing === i ? (
          <OwnForm
            key={i}
            kind={item.by}
            initial={item}
            stemGraph={stemOf(task.items, i)?.graph}
            sources={isPart(task.items, i) ? sourcesBefore(task.items, i).map((s) => ({ id: s.id, value: s.value, name: `התשובה לשאלה ${numberOf(task.items, s.at)}` })) : []}
            onSave={(next) => setPending({ i, item: next })}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <button key={i} className="button small" onClick={() => setEditing(i)}>
            לתקן את שאלה {numberOf(task.items, i)}
          </button>
        ),
      )}
    </section>
  )
}

/** תיקון של שאלה בסעיפים: ההתחלה, או סעיף אחד */
function FixChain({ items, at, open, onOpen, onSave }: { items: Item[]; at: number; open: 'start' | 'section' | null; onOpen: (what: 'start' | 'section' | null) => void; onSave: (item: ChainItem) => void }) {
  const group = groupsOf(items).find((g) => g.includes(at))!
  const chain = group.map((i) => items[i] as ChainItem)
  const item = items[at] as ChainItem
  const start = chain[0]!.start!
  if (open === 'start') return <StartForm initial={start} g={G} saveLabel="לשמור את ההתחלה" onSave={(next) => onSave({ ...item, start: next })} />
  if (open === 'section')
    return <SectionForm start={start} before={chain.slice(0, group.indexOf(at)).map((c) => c.step)} initial={item.step} seed={item.seed} g={G} saveLabel="לשמור את התיקון" onSave={(step) => onSave({ ...item, step })} onCancel={() => onOpen(null)} />
  return (
    <>
      {item.start && (
        <button className="button small" onClick={() => onOpen('start')}>
          לתקן את ההתחלה של שאלה {numberOf(items.slice(0, at + 1), at)}
        </button>
      )}
      <button className="button small" onClick={() => onOpen('section')}>
        לתקן את {placeName(items, at)}
      </button>
    </>
  )
}
