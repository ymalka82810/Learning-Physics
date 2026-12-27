import { collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { findSubtopic, topics } from '../../content/topics'
import { buildCard, type PlayerCard } from '../game/card'
import { db } from '../shared/firebase'
import { DEMO_CLASS, demoIds } from '../shared/owner'
import type { Profile } from '../shared/types'
import { missionQuestion, missions } from '../story/story'
import { addDays, dayOf } from '../study/plan'
import { answerSection, submitWork } from '../tasks/grade'
import { slotQuestion, slotsOf } from '../tasks/slots'
import { drawItems, type Task, type Work } from '../tasks/tasks'
import { chance, LINES, PUPILS, studyDay, type Pupil } from './plan'

/*
 * הכיתה לדוגמה חיה מהמכשיר של מנהלי האתר, כי אין שרת: בכל כניסה היא משלימה את הימים שעברו.
 * רק הם רואים אותה, וזה נאכף ב־firestore.rules.
 */

/** כמה ימים אחורה ממלאים בפעם הראשונה, ואחרי הפסקה ארוכה */
const BACK = 14
/** כמה תשובות אחרונות עוברות מהחשבון האמיתי */
const COPIED_ANSWERS = 200

const userRef = (uid: string) => doc(db, 'users', uid)
const inDemo = (...path: string[]) => doc(db, 'classes', DEMO_CLASS, ...(path as [string, string]))
const stateRef = () => inDemo('sim', 'state')

const emptyProfile = (name: string, photo: string | null, classId: string | null, createdAt: Date) => ({
  name,
  email: 'demo@example.com',
  photo,
  classId,
  joinCode: null,
  progress: {},
  lastPractice: null,
  createdAt,
  lastActive: serverTimestamp(),
})

/**
 * התלמיד שמנהל האתר משחק בו מתחיל מאיפה שהחשבון האמיתי נמצא ברגע הפיצול, ומשם כל אחד לעצמו.
 * אף אחד לא מתקדם במקומו: מטלות ומבחנים מחכים לו
 */
async function splitStudent(owner: Profile, realUid: string) {
  const student = demoIds(realUid).student
  if ((await getDoc(userRef(student))).exists()) return
  const real = userRef(realUid)
  const me = userRef(student)
  const [days, answers] = await Promise.all([
    getDocs(collection(real, 'days')),
    getDocs(query(collection(real, 'answers'), orderBy('at', 'desc'), limit(COPIED_ANSWERS))),
  ])
  for (const found of [...days.docs.map((d) => ['days', d] as const), ...answers.docs.map((d) => ['answers', d] as const)])
    await setDoc(doc(me, found[0], found[1].id), found[1].data())
  const { progress, lastPractice, skins, newsSeen, awards, daily } = owner
  const earned = Object.fromEntries(Object.entries({ skins, newsSeen, awards, daily }).filter(([, v]) => v !== undefined))
  // המסמך עצמו אחרי התשובות והימים: אם משהו נכשל קודם, ההעתקה תקרה שוב בכניסה הבאה
  await setDoc(me, { ...emptyProfile(owner.name, owner.photo, DEMO_CLASS, new Date()), ...earned, progress, lastPractice })
  await saveCard(student, buildCard(owner, []))
}

async function ensureClass(owner: Profile, realUid: string) {
  if (!(await getDoc(inDemo())).exists()) await setDoc(inDemo(), { name: 'כיתה לדוגמה', teacher: owner.name, createdAt: serverTimestamp() })
  // אותו שם ותמונה כמו בחשבון האמיתי, וההתקדמות נפרדת
  const start = new Date(Date.now() - BACK * 86_400_000)
  await splitStudent(owner, realUid)
  const people: [string, string, string | null, string | null][] = [
    [demoIds(realUid).teacher, owner.name, owner.photo, null],
    [demoIds(realUid).student, owner.name, owner.photo, DEMO_CLASS],
    ...PUPILS.map((p): [string, string, null, string] => [p.id, p.name, null, DEMO_CLASS]),
  ]
  for (const [uid, name, photo, classId] of people) {
    const found = await getDoc(userRef(uid))
    if (!found.exists()) await setDoc(userRef(uid), emptyProfile(name, photo, classId, start))
    else if (found.data().name !== name || found.data().photo !== photo) await updateDoc(userRef(uid), { name, photo })
  }
}

/** משלים את הימים שעוד לא קרו, עד היום ועד בכלל. כל יום קורה פעם אחת */
async function study(today: string) {
  const through = (await getDoc(stateRef())).data()?.through as string | undefined
  if (through && through >= today) return
  const first = through && through > addDays(today, -BACK) ? addDays(through, 1) : addDays(today, -BACK)
  for (const pupil of PUPILS) {
    const ref = userRef(pupil.id)
    const profile = (await getDoc(ref)).data() as Profile
    let progress = profile.progress
    let solved: ReturnType<typeof studyDay>['solved'] = []
    let seen = new Date()
    for (let day = first; day <= today; day = addDays(day, 1)) {
      const result = studyDay(pupil, day, progress)
      if (result.solved.length === 0) continue
      progress = result.progress
      solved = result.solved
      seen = new Date(`${day}T${Object.keys(result.hours)[0]}:00:00`)
      await setDoc(doc(db, 'users', pupil.id, 'days', day), { hours: result.hours })
    }
    if (solved.length === 0) continue
    const batch = writeBatch(db)
    // התשובות של יום התרגול האחרון, כדי שיהיה מה לראות בעמוד של התלמיד
    for (const s of solved) {
      const mission = missions.find((m) => m.templateId === s.templateId)!
      const q = missionQuestion(mission)
      batch.set(doc(collection(ref, 'answers')), {
        templateId: q.templateId, subtopicId: s.subtopicId, difficulty: q.difficulty, seed: q.seed, numbers: q.numbers,
        value: s.correct ? q.answer : Math.round(q.answer * 130 + 100) / 100, expected: q.answer, correct: s.correct, hintUsed: s.hint, at: serverTimestamp(),
      })
    }
    // מתי נראה: בשעה שבה תרגל, ולא רגע המילוי
    batch.update(ref, { progress, lastActive: Timestamp.fromMillis(Math.min(seen.getTime(), Date.now())) })
    await batch.commit()
    const card = buildCard({ ...profile, progress }, chance(pupil.id, 'show') > 0.4 ? ['record', 'rate', 'streak'] : [])
    await saveCard(pupil.id, card)
  }
  await setDoc(stateRef(), { through: today })
}

async function saveCard(uid: string, card: PlayerCard) {
  await setDoc(inDemo('players', uid), card)
}

const SAMPLE_TITLE = 'מטלה לדוגמה'
const WEEK = 7 * 86_400_000

const velocity = () => topics.flatMap((t) => t.subtopics).filter((s) => s.id.startsWith('velocity') && findSubtopic(s.id)!.subtopic.templates.length > 0)

/** מה שהמורה לדוגמה נותן לבד: מטלה פעם בשבוע, ומבחן אחד */
async function teach(tasks: Task[], exams: number) {
  const list = velocity()
  const latest = Math.max(0, ...tasks.map((t) => t.createdAt?.toMillis() ?? Date.now()))
  if (Date.now() - latest > WEEK) {
    const subtopic = list[tasks.length % list.length]!
    await setDoc(doc(collection(db, 'classes', DEMO_CLASS, 'tasks')), {
      title: `${SAMPLE_TITLE}: ${subtopic.title}`,
      items: drawItems(subtopic, 'mixed', 3, [], false),
      due: Timestamp.fromMillis(Date.now() + WEEK),
      tolerance: 1,
      createdAt: serverTimestamp(),
    })
  }
  if (exams === 0) {
    const exam = doc(collection(db, 'classes', DEMO_CLASS, 'exams'))
    const items = drawItems(list[0]!, 'mixed', 3, [], false)
    const batch = writeBatch(db)
    batch.set(exam, { title: 'מבחן לדוגמה', minutes: 30, count: items.length, opens: null, due: null, tolerance: 1, createdAt: serverTimestamp() })
    batch.set(doc(exam, 'paper', 'items'), { items })
    await batch.commit()
  }
}

/** התשובות של תלמיד לכל השאלות: נכונות לפי הרמה שלו */
function answersOf(pupil: Pupil, id: string, task: Pick<Task, 'items'>) {
  const answers: Record<string, number> = {}
  task.items.forEach((_, i) => {
    for (const slot of slotsOf(task.items, i)) {
      const right = slotQuestion(task.items, slot)?.answer
      if (right === undefined) continue
      answers[slot.id] = chance(pupil.id, id, slot.id) < pupil.skill ? right : Math.round(right * 1.3 * 100 + 100) / 100
    }
  })
  return answers
}

/** הגיע הזמן של התלמיד להגיש את מה שנפתח ב־from */
const isTime = (pupil: Pupil, from: number) => pupil.delay !== null && Date.now() - from >= pupil.delay * 60_000

async function handIn() {
  const root = ['classes', DEMO_CLASS] as const
  const [tasksFound, examsFound] = await Promise.all([getDocs(collection(db, ...root, 'tasks')), getDocs(collection(db, ...root, 'exams'))])
  const tasks = tasksFound.docs.map((d) => ({ id: d.id, ...(d.data({ serverTimestamps: 'estimate' }) as Omit<Task, 'id'>) }))
  await teach(tasks, examsFound.size)
  const now = Date.now()
  for (const pupil of PUPILS) {
    const ref = doc(db, ...root, 'taskResults', pupil.id)
    const done = ((await getDoc(ref)).data()?.tasks ?? {}) as Record<string, Work>
    for (const task of tasks) {
      const from = task.opens?.toMillis() ?? task.createdAt?.toMillis() ?? now
      if (done[task.id] || !isTime(pupil, from) || (task.due && task.due.toMillis() <= now)) continue
      const answers = answersOf(pupil, task.id, task)
      if (Object.keys(answers).length === 0) continue
      const work = submitWork(task, answerSection(task, { results: [], misses: [] }, answers, now), now)
      await setDoc(ref, { tasks: { [task.id]: work }, last: task.id }, { merge: true })
    }
    for (const found of examsFound.docs) {
      const exam = found.data({ serverTimestamps: 'estimate' })
      const from = (exam.opens ?? exam.createdAt)?.toMillis() ?? now
      if (!isTime(pupil, from) || (exam.opens && exam.opens.toMillis() > now) || (exam.due && exam.due.toMillis() <= now)) continue
      const sheet = doc(found.ref, 'sheets', pupil.id)
      if ((await getDoc(sheet)).exists()) continue
      const items = (await getDoc(doc(found.ref, 'paper', 'items'))).data()?.items as Task['items'] | undefined
      if (!items) continue
      await setDoc(sheet, { startedAt: serverTimestamp(), answers: {} })
      await updateDoc(sheet, { answers: answersOf(pupil, found.id, { items }), submittedAt: serverTimestamp() })
    }
  }
}

/** שורה בצ'אט הכיתתי פעם ביום, ושאלה אחת בפרטי בהתחלה */
async function talk(today: string) {
  const day = Math.floor(Date.parse(today) / 86_400_000)
  const say = async (id: string, pupil: Pupil, text: string, place: string[]) => {
    const ref = doc(db, 'classes', DEMO_CLASS, ...(place as [string]), id)
    if ((await getDoc(ref)).exists()) return false
    await setDoc(ref, { uid: pupil.id, name: pupil.name, fromAdmin: false, kind: 'text', text, at: serverTimestamp() })
    return true
  }
  // בפעם הראשונה כמה שורות, כדי שהצ'אט לא יהיה ריק
  const from = (await getDocs(collection(db, 'classes', DEMO_CLASS, 'chat'))).empty ? day - 3 : day
  for (let d = from; d <= day; d++) await say(`sim${d}`, PUPILS[d % 5]!, LINES[d % LINES.length]!, ['chat'])
  const noa = PUPILS[0]!
  if (await say('sim', noa, 'אפשר עזרה בשאלה על מהירות ממוצעת?', ['private', noa.id, 'chat']))
    await setDoc(inDemo('private', noa.id), { name: noa.name, fromAdmin: false, at: serverTimestamp() })
}

let running: Promise<void> | null = null

/** מביא את הכיתה לדוגמה למצב של עכשיו. קריאה בזמן שהיא כבר רצה מצטרפת אליה */
export function liveDemo(owner: Profile, realUid: string): Promise<void> {
  running ??= (async () => {
    await ensureClass(owner, realUid)
    // מהגרסה הקודמת, כשמנהל האתר הופיע בכיתה לדוגמה בחשבון האמיתי שלו
    await deleteDoc(inDemo('players', realUid))
    const today = dayOf()
    await study(today)
    await handIn()
    await talk(today)
  })().finally(() => {
    running = null
  })
  return running
}
