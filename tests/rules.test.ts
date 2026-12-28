import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import {
  addDoc,
  Bytes,
  collection,
  deleteDoc,
  deleteField,
  doc,
  documentId,
  FieldPath,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { OWNER_UID } from '../src/shared/owner'

let env: RulesTestEnvironment
const email = (uid: string) => `${uid}@example.com`
const as = (uid: string) => env.authenticatedContext(uid, { email: email(uid) }).firestore()
const anonymous = () => env.unauthenticatedContext().firestore()

const profile = (uid: string, classId: string | null = null, joinCode: string | null = null) => ({
  name: uid,
  email: email(uid),
  photo: null,
  classId,
  joinCode,
  progress: {},
  lastPractice: null,
  createdAt: new Date(0),
  lastActive: new Date(0),
})
const inquiry = (uid: string, classId: string | null) => ({
  uid,
  name: uid,
  classId,
  type: 'physics',
  text: 'למה מחלקים בזמן?',
  status: 'new',
  ownerSeen: true,
  question: null,
  device: null,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
})
const answer = () => ({
  templateId: 'velocity-4-when',
  subtopicId: 'velocity-4',
  difficulty: 'easy',
  seed: 1,
  numbers: { distance: 300 },
  value: 10,
  expected: 10,
  correct: true,
  hintUsed: false,
  at: serverTimestamp(),
})

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-learning-physics',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
afterAll(() => env.cleanup())

// dana ו־omer בכיתה א׳, noa בכיתה ב׳, new עוד לא הצטרף. teacher מורה של כיתה א׳, head מורה של שתי הכיתות.
// מנהל האתר הוא OWNER_UID, ואין לו שום תפקיד בכיתה
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore()
    await Promise.all([
      setDoc(doc(db, 'classes/a'), { name: 'כיתה א', createdAt: new Date(0) }),
      setDoc(doc(db, 'classes/b'), { name: 'כיתה ב', createdAt: new Date(0) }),
      setDoc(doc(db, 'classCodes/CODEAAAA'), { classId: 'a', className: 'כיתה א' }),
      setDoc(doc(db, 'classCodes/CODEBBBB'), { classId: 'b', className: 'כיתה ב' }),
      setDoc(doc(db, 'users/dana'), profile('dana', 'a', 'CODEAAAA')),
      setDoc(doc(db, 'users/omer'), profile('omer', 'a', 'CODEAAAA')),
      setDoc(doc(db, 'users/noa'), profile('noa', 'b', 'CODEBBBB')),
      setDoc(doc(db, 'users/new'), profile('new')),
      setDoc(doc(db, 'users/head'), profile('head')),
      setDoc(doc(db, 'users/teacher'), profile('teacher', 'a', 'CODEAAAA')),
      setDoc(doc(db, 'roles/head'), { role: 'class', classIds: ['a', 'b'] }),
      setDoc(doc(db, 'roles/teacher'), { role: 'class', classId: 'a' }),
      setDoc(doc(db, 'users/dana/answers/1'), { ...answer(), at: new Date(0) }),
      setDoc(doc(db, 'inquiries/dana1'), { ...inquiry('dana', 'a'), createdAt: new Date(0), updatedAt: new Date(0) }),
    ])
  })
})

describe('פרטי משתמשים', () => {
  it('בלי כניסה לא רואים כלום', async () => {
    await assertFails(getDoc(doc(anonymous(), 'users/dana')))
    await assertFails(getDocs(collection(anonymous(), 'inquiries')))
    await assertFails(getDoc(doc(anonymous(), 'classCodes/CODEAAAA')))
  })
  it('תלמיד רואה רק את עצמו', async () => {
    await assertSucceeds(getDoc(doc(as('dana'), 'users/dana')))
    await assertFails(getDoc(doc(as('omer'), 'users/dana')))
    await assertFails(getDocs(collection(as('omer'), 'users')))
    await assertFails(getDocs(collection(as('omer'), 'users/dana/answers')))
  })
  it('מורה רואה רק את הכיתות שלו', async () => {
    const users = (uid: string) => collection(as(uid), 'users')
    await assertSucceeds(getDocs(query(users('teacher'), where('classId', '==', 'a'))))
    await assertFails(getDocs(query(users('teacher'), where('classId', '==', 'b'))))
    await assertFails(getDocs(users('teacher')))
    await assertFails(getDoc(doc(as('teacher'), 'users/noa')))
    await assertSucceeds(getDocs(query(users('head'), where('classId', 'in', ['a', 'b']))))
    await assertFails(getDocs(users('head')))
    await assertSucceeds(getDocs(collection(as('teacher'), 'users/dana/answers')))
    await assertFails(getDocs(collection(as('teacher'), 'users/noa/answers')))
  })
  it('יוצרים רק את הפרופיל של עצמך, עם הדואר האמיתי ובלי כיתה', async () => {
    const db = as('fresh')
    await assertFails(setDoc(doc(db, 'users/other'), profile('other')))
    await assertFails(setDoc(doc(db, 'users/fresh'), { ...profile('fresh'), email: 'someone@example.com' }))
    await assertFails(setDoc(doc(db, 'users/fresh'), profile('fresh', 'a')))
    await assertFails(setDoc(doc(db, 'users/fresh'), { ...profile('fresh'), role: 'head' }))
    await assertSucceeds(setDoc(doc(db, 'users/fresh'), profile('fresh')))
  })
})

describe('הצטרפות לכיתה', () => {
  const ask = (uid = 'new', classId = 'a', code = 'CODEAAAA') => ({
    classId,
    className: classId === 'a' ? 'כיתה א' : 'כיתה ב',
    code,
    name: uid,
    email: email(uid),
    photo: null,
    status: 'waiting',
    at: serverTimestamp(),
  })
  const mine = () => doc(as('new'), 'joinRequests/new')
  const approve = (uid: string, classId = 'a', joinCode = 'CODEAAAA') => {
    const db = as(uid)
    const batch = writeBatch(db)
    batch.update(doc(db, 'users/new'), { classId, joinCode })
    batch.delete(doc(db, 'joinRequests/new'))
    return batch.commit()
  }

  it('תלמיד לא נכנס לבד, גם עם קוד נכון', async () => {
    const me = doc(as('new'), 'users/new')
    await assertFails(updateDoc(me, { classId: 'a' }))
    await assertFails(updateDoc(me, { classId: 'a', joinCode: 'CODEAAAA' }))
    await assertSucceeds(setDoc(mine(), ask()))
    await assertFails(updateDoc(me, { classId: 'a', joinCode: 'CODEAAAA' }))
  })
  it('מנהל נכנס לבד לכיתה שלו, עם קוד נכון', async () => {
    const me = doc(as('head'), 'users/head')
    await assertFails(updateDoc(me, { classId: 'a', joinCode: 'CODEBBBB' }))
    await assertSucceeds(updateDoc(me, { classId: 'a', joinCode: 'CODEAAAA' }))
  })
  it('מבקשים רק בשם עצמך, עם קוד שקיים ושייך לכיתה', async () => {
    await assertFails(setDoc(mine(), ask('new', 'a', 'WRONGONE')))
    await assertFails(setDoc(mine(), ask('new', 'a', 'CODEBBBB')))
    await assertFails(setDoc(mine(), { ...ask(), name: 'מישהו אחר' }))
    await assertFails(setDoc(mine(), { ...ask(), email: 'someone@example.com' }))
    await assertFails(setDoc(mine(), { ...ask(), status: 'rejected' }))
    await assertFails(setDoc(doc(as('new'), 'joinRequests/dana'), ask()))
    await assertFails(setDoc(doc(as('dana'), 'joinRequests/dana'), ask('dana', 'b', 'CODEBBBB')))
    await assertSucceeds(getDoc(mine()))
    await assertSucceeds(setDoc(mine(), ask()))
    await assertSucceeds(deleteDoc(mine()))
  })
  it('רק מנהלי הכיתה רואים את הבקשה', async () => {
    await setDoc(mine(), ask())
    const all = (uid: string) => collection(as(uid), 'joinRequests')
    await assertSucceeds(getDocs(query(all('teacher'), where('classId', 'in', ['a']))))
    await assertSucceeds(getDocs(query(all('head'), where('classId', 'in', ['a', 'b']))))
    await assertFails(getDocs(all('head')))
    await assertFails(getDocs(all('teacher')))
    await assertFails(getDocs(query(all('dana'), where('classId', 'in', ['a']))))
    await assertFails(getDoc(doc(as('dana'), 'joinRequests/new')))
  })
  it('המנהל מאשר, ורק לכיתה שביקשו', async () => {
    await assertFails(approve('teacher'))
    await setDoc(mine(), ask())
    await assertFails(approve('dana'))
    await assertFails(approve('teacher', 'b', 'CODEBBBB'))
    await assertFails(updateDoc(doc(as('teacher'), 'users/new'), { classId: 'a', joinCode: 'CODEAAAA', name: 'אחר' }))
    await assertSucceeds(approve('teacher'))
  })
  it('מנהל של כיתה אחת לא מטפל בבקשה לכיתה אחרת', async () => {
    await setDoc(mine(), ask('new', 'b', 'CODEBBBB'))
    await assertFails(approve('teacher', 'b', 'CODEBBBB'))
    await assertFails(updateDoc(doc(as('teacher'), 'joinRequests/new'), { status: 'rejected' }))
  })
  it('דחייה נשארת, ואפשר לאשר אחריה', async () => {
    await setDoc(mine(), ask())
    await assertFails(updateDoc(mine(), { status: 'rejected' }))
    await assertSucceeds(updateDoc(doc(as('teacher'), 'joinRequests/new'), { status: 'rejected' }))
    await assertFails(setDoc(mine(), ask()))
    await assertSucceeds(approve('teacher'))
  })
  it('תלמיד לא יכול לראות את רשימת הקודים או הכיתות', async () => {
    await assertFails(getDocs(collection(as('new'), 'classCodes')))
    await assertFails(getDocs(collection(as('new'), 'classes')))
    await assertFails(getDoc(doc(as('new'), 'classes/a')))
    await assertSucceeds(getDoc(doc(as('dana'), 'classes/a')))
  })
  it('עדכון התקדמות ממשיך לעבוד גם אחרי שקוד הכיתה הוחלף', async () => {
    await env.withSecurityRulesDisabled((c) => deleteDoc(doc(c.firestore(), 'classCodes/CODEAAAA')))
    const progress = { answered: 1, correct: 1, recent: '1' }
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { 'progress.velocity-4': progress }))
  })
})

describe('סקינים', () => {
  it('כל אחד בוחר רק לעצמו', async () => {
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { 'skins.train': 'steam-train' }))
    await assertFails(updateDoc(doc(as('omer'), 'users/dana'), { 'skins.train': 'steam-train' }))
    await assertFails(updateDoc(doc(as('dana'), 'users/dana'), { skins: 'steam-train' }))
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { 'awards.trophy:road:done': false }))
    await assertFails(updateDoc(doc(as('omer'), 'users/dana'), { 'awards.trophy:road:done': true }))
    await assertFails(updateDoc(doc(as('dana'), 'users/dana'), { awards: 'card:graphs' }))
  })
})

describe('כרטיס בכיתה', () => {
  const card = (name: string) => ({ name, points: 120, stats: {} })
  const at = (uid: string, path: string) => doc(as(uid), path)
  beforeEach(() =>
    env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'classes/a/players/dana'), card('dana'))),
  )
  it('רק הכיתה והמנהלים שלה רואים', async () => {
    for (const uid of ['omer', 'teacher', 'head'])
      await assertSucceeds(getDocs(collection(as(uid), 'classes/a/players')))
    for (const uid of ['noa', 'new', OWNER_UID]) await assertFails(getDocs(collection(as(uid), 'classes/a/players')))
    await assertFails(getDoc(doc(anonymous(), 'classes/a/players/dana')))
  })
  it('כל אחד כותב ומוחק רק את הכרטיס שלו, בכיתה שלו ובשם שלו', async () => {
    await assertSucceeds(setDoc(at('omer', 'classes/a/players/omer'), card('omer')))
    await assertFails(setDoc(at('omer', 'classes/a/players/dana'), card('dana')))
    await assertFails(setDoc(at('omer', 'classes/b/players/omer'), card('omer')))
    await assertFails(setDoc(at('omer', 'classes/a/players/omer'), card('dana')))
    await assertFails(deleteDoc(at('omer', 'classes/a/players/dana')))
    await assertSucceeds(deleteDoc(at('dana', 'classes/a/players/dana')))
  })
  it('מורה של הכיתה לא מופיע בדירוג שלה', async () => {
    await assertFails(setDoc(at('teacher', 'classes/a/players/teacher'), card('teacher')))
  })
  it('מנהל האתר שלומד בכיתה מופיע בדירוג שלה, ומי שלא הצטרף לא', async () => {
    await env.withSecurityRulesDisabled((c) =>
      setDoc(doc(c.firestore(), `users/${OWNER_UID}`), profile(OWNER_UID, 'a', 'CODEAAAA')),
    )
    await assertSucceeds(setDoc(at(OWNER_UID, `classes/a/players/${OWNER_UID}`), card(OWNER_UID)))
    await assertFails(setDoc(at(OWNER_UID, `classes/b/players/${OWNER_UID}`), card(OWNER_UID)))
  })
  it('את כרטיס התלמיד מוחקים הוא או המורה, ולא מנהל האתר', async () => {
    await assertFails(deleteDoc(at(OWNER_UID, 'classes/a/players/dana')))
    await assertFails(deleteDoc(at('omer', 'classes/a/players/dana')))
    await assertSucceeds(deleteDoc(at('teacher', 'classes/a/players/dana')))
  })
  it('מורה מוסיף כרטיס לתלמיד שעוד לא נכנס', async () => {
    await env.withSecurityRulesDisabled((c) => deleteDoc(doc(c.firestore(), 'classes/a/players/dana')))
    const mine = (uid: string) => at(uid, 'classes/a/players/dana')
    await assertFails(setDoc(mine('omer'), { ...card('dana'), points: 0 }))
    await assertFails(setDoc(mine('teacher'), { ...card('dana'), stats: { rate: 50 } }))
    await assertFails(setDoc(mine('teacher'), card('other')))
    await assertFails(setDoc(at('teacher', 'classes/a/players/noa'), card('noa')))
    await assertFails(setDoc(at('head', 'classes/a/players/teacher'), card('teacher')))
    await assertSucceeds(setDoc(mine('teacher'), card('dana')))
  })
  it('מורה מעדכן בכרטיס קיים רק נקודות שהתיישנו, ורק של תלמידי הכיתה', async () => {
    const mine = (uid: string) => at(uid, 'classes/a/players/dana')
    await assertSucceeds(updateDoc(mine('teacher'), { points: 5000 }))
    await assertSucceeds(updateDoc(mine('head'), { points: 6000 }))
    await assertFails(updateDoc(mine('teacher'), { points: -1 }))
    await assertFails(updateDoc(mine('teacher'), { points: 7000, name: 'other' }))
    await assertFails(updateDoc(mine('teacher'), { stats: { rate: 50 } }))
    await assertFails(updateDoc(mine('omer'), { points: 7000 }))
    await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), 'users/dana'), { classId: null }))
    await assertFails(updateDoc(mine('teacher'), { points: 7000 }))
  })
  it('בכרטיס מותרת רק התמונה של החשבון עצמו', async () => {
    const photo = 'https://example.com/dana.png'
    await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), 'users/dana'), { photo }))
    await assertSucceeds(setDoc(at('dana', 'classes/a/players/dana'), { ...card('dana'), photo }))
    await assertFails(setDoc(at('dana', 'classes/a/players/dana'), { ...card('dana'), photo: 'https://example.com/other.png' }))
  })
  it('בכרטיס מותרת מסגרת, כמזהה קצר', async () => {
    const mine = at('dana', 'classes/a/players/dana')
    await assertSucceeds(setDoc(mine, { ...card('dana'), frame: 'set-newton' }))
    await assertFails(setDoc(mine, { ...card('dana'), frame: 'x'.repeat(41) }))
    await assertFails(setDoc(mine, { ...card('dana'), frame: { url: 'x' } }))
  })
  it('בכרטיס מותרים תפוחים, כמספר שלם והגיוני, והמורה מעדכן אותם', async () => {
    const mine = at('dana', 'classes/a/players/dana')
    await assertSucceeds(setDoc(mine, { ...card('dana'), apples: 417 }))
    await assertFails(setDoc(mine, { ...card('dana'), apples: -1 }))
    await assertFails(setDoc(mine, { ...card('dana'), apples: 'many' }))
    await assertSucceeds(setDoc(mine, { ...card('dana'), apples: 417, grown: 12 }))
    await assertFails(setDoc(mine, { ...card('dana'), grown: 97 }))
    await assertFails(setDoc(mine, { ...card('dana'), grown: 1.5 }))
    await assertSucceeds(updateDoc(at('teacher', 'classes/a/players/dana'), { points: 120, apples: 12 }))
    await assertFails(updateDoc(at('teacher', 'classes/a/players/dana'), { apples: 1.5 }))
  })

  it('מקבלים רק סטטיסטיקות מוכרות ונקודות הגיוניות', async () => {
    const mine = at('dana', 'classes/a/players/dana')
    const stats = { record: { wins: 3, losses: 1 }, rate: 75, streak: 2, items: ['steam-train'] }
    await assertSucceeds(setDoc(mine, { ...card('dana'), stats }))
    await assertSucceeds(setDoc(mine, { ...card('dana'), stats: { rate: 75 } }))
    await assertFails(setDoc(mine, { ...card('dana'), stats: { email: 'x' } }))
    await assertFails(setDoc(mine, { ...card('dana'), stats: { rate: 101 } }))
    await assertFails(setDoc(mine, { ...card('dana'), points: -1 }))
    await assertFails(setDoc(mine, { ...card('dana'), email: 'dana@example.com' }))
  })
})

const request = (uid: string, className = 'כיתה ג') => ({ className, name: uid, email: email(uid), photo: null, status: 'waiting', at: serverTimestamp() })

/** מה שקורה בלחיצה על ״אישור״ אצל מנהל האתר */
function approve(uid: string, classId: string, classIds = [classId], by = OWNER_UID) {
  const db = as(by)
  const batch = writeBatch(db)
  batch.set(doc(db, `classes/${classId}`), { name: 'כיתה ג', teacher: uid, createdAt: serverTimestamp() })
  batch.set(doc(db, `classCodes/CODE-${classId}-X`), { classId, className: 'כיתה ג' })
  batch.set(doc(db, `roles/${uid}`), { role: 'class', classIds })
  batch.delete(doc(db, `classRequests/${uid}`))
  return batch.commit()
}
const ask = (uid: string) => setDoc(doc(as(uid), `classRequests/${uid}`), request(uid))

describe('פתיחת כיתה', () => {
  it('כל אחד מבקש בשם עצמו, ורק הוא ומנהל האתר רואים', async () => {
    await assertFails(setDoc(doc(as('dana'), 'classRequests/omer'), request('omer')))
    await assertFails(setDoc(doc(as('dana'), 'classRequests/dana'), { ...request('dana'), name: 'אחר' }))
    await assertSucceeds(ask('dana'))
    await assertSucceeds(getDoc(doc(as('dana'), 'classRequests/dana')))
    await assertSucceeds(getDocs(collection(as(OWNER_UID), 'classRequests')))
    for (const uid of ['omer', 'teacher']) await assertFails(getDoc(doc(as(uid), 'classRequests/dana')))
    await assertFails(updateDoc(doc(as('dana'), 'classRequests/dana'), { status: 'rejected' }))
    await assertSucceeds(updateDoc(doc(as(OWNER_UID), 'classRequests/dana'), { status: 'rejected' }))
  })
  it('אף אחד לא ממנה את עצמו, ורק מנהל האתר פותח כיתה', async () => {
    await ask('dana')
    await assertFails(setDoc(doc(as('dana'), 'roles/dana'), { role: 'class', classIds: ['a'] }))
    await assertFails(approve('dana', 'c', ['c'], 'dana'))
    await assertFails(approve('dana', 'c', ['c'], 'teacher'))
    await assertFails(setDoc(doc(as('teacher'), 'classes/c'), { name: 'כיתה ג', teacher: 'x', createdAt: serverTimestamp() }))
  })
  it('אחרי אישור המבקש הוא המורה, ומנהל האתר לא רואה את הכיתה מבפנים', async () => {
    await ask('new')
    await assertSucceeds(approve('new', 'c'))
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'users/pupil'), profile('pupil', 'c', 'CODE-c-X')))
    await assertSucceeds(getDocs(query(collection(as('new'), 'users'), where('classId', '==', 'c'))))
    await assertSucceeds(getDocs(query(collection(as('new'), 'classCodes'), where('classId', '==', 'c'))))
    await assertFails(getDocs(query(collection(as(OWNER_UID), 'users'), where('classId', '==', 'c'))))
    await assertFails(getDoc(doc(as(OWNER_UID), 'users/pupil')))
  })
  it('מורה שמבקש כיתה נוספת מקבל אותה בלי לאבד את הקודמת', async () => {
    await ask('teacher')
    await assertFails(approve('teacher', 'c', ['c']))
    await assertSucceeds(approve('teacher', 'c', ['a', 'c']))
  })
  it('באישור לא מצרפים כיתה קיימת, ולא בלי בקשה', async () => {
    await assertFails(approve('dana', 'c'))
    await ask('dana')
    await assertFails(setDoc(doc(as(OWNER_UID), 'roles/dana'), { role: 'class', classIds: ['a'] }))
    await assertFails(approve('dana', 'c', ['c', 'a']))
    await assertFails(approve('dana', 'demo'))
  })
})

describe('מנהל האתר', () => {
  const owner = () => as(OWNER_UID)
  /** כיתה שנפתחה אחרי שהתחילו לבקש, עם מורה, תלמידים ותוכן */
  beforeEach(async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await setDoc(doc(db, 'classes/n'), { name: 'חדשה', teacher: 'teacher', createdAt: new Date('2027-01-05') })
      await setDoc(doc(db, 'users/pupil'), profile('pupil', 'n', 'X'))
      await setDoc(doc(db, 'users/pupil/answers/1'), { ...answer(), at: new Date(0) })
      await setDoc(doc(db, 'classes/n/players/pupil'), { name: 'pupil', points: 1, stats: {} })
      await setDoc(doc(db, 'classes/n/taskResults/pupil'), { tasks: {}, last: 't' })
      await setDoc(doc(db, 'classes/n/private/pupil/chat/1'), { uid: 'pupil', text: 'שלום', at: new Date(0) })
      await setDoc(doc(db, 'classes/n/chat/1'), { uid: 'pupil', text: 'שלום', at: new Date(0) })
      await setDoc(doc(db, 'classes/n/exams/e/sheets/pupil'), { answers: {} })
    })
  })
  const hidden = ['users/pupil', 'users/pupil/answers/1', 'classes/n/players/pupil', 'classes/n/taskResults/pupil', 'classes/n/private/pupil/chat/1', 'classes/n/chat/1', 'classes/n/exams/e/sheets/pupil']

  it('לא קורא שום דבר על תלמיד', async () => {
    for (const path of hidden) await assertFails(getDoc(doc(owner(), path)))
    await assertFails(getDocs(collection(owner(), 'users')))
    await assertFails(getDocs(collection(owner(), 'joinRequests')))
    await assertFails(getDocs(collection(owner(), 'classCodes')))
    await assertSucceeds(getDocs(collection(owner(), 'classes')))
    await assertSucceeds(getDocs(collection(owner(), 'roles')))
    await assertSucceeds(getDocs(collection(owner(), 'inquiries')))
  })
  it('לא נעשה מורה של כיתה קיימת, לא משנה אותה ולא מוחק אותה', async () => {
    await assertFails(setDoc(doc(owner(), `roles/${OWNER_UID}`), { role: 'class', classIds: ['n'] }))
    await setDoc(doc(owner(), `users/${OWNER_UID}`), profile(OWNER_UID))
    await ask(OWNER_UID)
    await assertFails(setDoc(doc(owner(), `roles/${OWNER_UID}`), { role: 'class', classIds: ['n'] }))
    await assertFails(deleteDoc(doc(owner(), 'classes/n')))
    await assertFails(setDoc(doc(owner(), 'classes/n'), { name: 'אחרת', teacher: 'x', createdAt: serverTimestamp() }))
    await assertFails(setDoc(doc(owner(), 'classCodes/OWNERCODE'), { classId: 'n', className: 'חדשה' }))
    await assertFails(updateDoc(doc(owner(), 'users/pupil'), { classId: null, joinCode: null }))
    await assertFails(deleteDoc(doc(owner(), 'roles/teacher')))
  })
  it('כיתה ישנה בלי מורה: אפשר להיות המורה שלה', async () => {
    await assertSucceeds(setDoc(doc(owner(), `roles/${OWNER_UID}`), { role: 'class', classIds: ['b'] }))
    await assertSucceeds(getDocs(query(collection(owner(), 'users'), where('classId', '==', 'b'))))
    await assertFails(setDoc(doc(owner(), `roles/${OWNER_UID}`), { role: 'class', classIds: ['b', 'n'] }))
  })
  it('רואה את המספרים של כל כיתה, ורק המורה כותב אותם', async () => {
    const stats = { students: 3, active: 2, answered: 10, correct: 7, at: serverTimestamp() }
    const summary = (uid: string) => doc(as(uid), 'classes/a/summary/stats')
    await assertSucceeds(setDoc(summary('teacher'), stats))
    await assertFails(setDoc(summary('teacher'), { ...stats, students: 2 }))
    await assertSucceeds(setDoc(summary('teacher'), { ...stats, students: 2, answered: 0, correct: 0 }))
    await assertFails(setDoc(summary('teacher'), { ...stats, names: ['dana'] }))
    await assertSucceeds(getDoc(summary(OWNER_UID)))
    await assertFails(setDoc(summary(OWNER_UID), stats))
    await assertFails(getDoc(summary('dana')))
    await assertFails(setDoc(summary('dana'), stats))
  })
  it('בכיתה לדוגמה הוא גם מורה וגם תלמיד, ורק הוא', async () => {
    const db = owner()
    await setDoc(doc(db, `users/${OWNER_UID}`), profile(OWNER_UID))
    await assertSucceeds(setDoc(doc(db, 'classes/demo'), { name: 'כיתה לדוגמה', teacher: 'x', createdAt: serverTimestamp() }))
    const say = (fromAdmin: boolean) => addDoc(collection(db, 'classes/demo/chat'), { uid: OWNER_UID, name: OWNER_UID, fromAdmin, kind: 'text', text: 'שלום', at: serverTimestamp() })
    await assertSucceeds(say(true))
    await assertSucceeds(say(false))
    await assertSucceeds(setDoc(doc(db, `classes/demo/players/${OWNER_UID}`), { name: OWNER_UID, points: 0, stats: {} }))
    await assertSucceeds(getDocs(query(collection(db, 'users'), where('classId', 'in', ['demo']))))
    await assertFails(getDoc(doc(as('dana'), 'classes/demo')))
  })
})

describe('מנהלי אתר נוספים', () => {
  const second = (verified = true) => env.authenticatedContext('second', { email: 'Second@Example.com', email_verified: verified }).firestore()
  const entry = () => ({ at: serverTimestamp() })
  const add = () => assertSucceeds(setDoc(doc(as(OWNER_UID), 'siteAdmins/second@example.com'), entry()))

  it('רק המנהל הראשי מוסיף, מסיר ורואה את הרשימה', async () => {
    await assertFails(setDoc(doc(second(), 'siteAdmins/second@example.com'), entry()))
    await assertFails(setDoc(doc(as(OWNER_UID), 'siteAdmins/Second@Example.com'), entry()))
    await add()
    await assertSucceeds(getDoc(doc(second(), 'siteAdmins/second@example.com')))
    await assertFails(getDoc(doc(as('dana'), 'siteAdmins/second@example.com')))
    await assertFails(getDocs(collection(second(), 'siteAdmins')))
    await assertFails(setDoc(doc(second(), 'siteAdmins/dana@example.com'), entry()))
    await assertFails(deleteDoc(doc(second(), 'siteAdmins/second@example.com')))
    await assertSucceeds(getDocs(collection(as(OWNER_UID), 'siteAdmins')))
    await assertSucceeds(deleteDoc(doc(as(OWNER_UID), 'siteAdmins/second@example.com')))
    await assertFails(getDocs(collection(second(), 'inquiries')))
  })
  it('מקבל את הרשאות מנהל האתר, בלי לראות תלמידים', async () => {
    await assertFails(getDocs(collection(second(), 'classRequests')))
    await add()
    for (const path of ['classRequests', 'classes', 'roles', 'inquiries']) await assertSucceeds(getDocs(collection(second(), path)))
    await assertSucceeds(updateDoc(doc(second(), 'inquiries/dana1'), { status: 'answered', ownerSeen: false }))
    await assertFails(getDocs(collection(second(), 'users')))
    await assertFails(getDoc(doc(second(), 'users/dana')))
    await assertFails(setDoc(doc(second(), 'roles/second'), { role: 'class', classIds: ['b'] }))
    await assertFails(getDocs(collection(second(false), 'inquiries')))
  })
  it('נכנס לכיתה לדוגמה כמורה וכתלמיד', async () => {
    const at = 'users/demo-student-second'
    const student = { ...profile('demo-student-second', 'demo'), email: 'demo@example.com' }
    await assertFails(setDoc(doc(second(), at), student))
    await add()
    await assertSucceeds(setDoc(doc(second(), 'classes/demo'), { name: 'כיתה לדוגמה', teacher: 'x', createdAt: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(second(), at), student))
    await assertSucceeds(getDocs(query(collection(second(), 'users'), where('classId', 'in', ['demo']))))
  })
})

describe('תשובות', () => {
  it('תלמיד שומר רק אצל עצמו, ולא משנה בדיעבד', async () => {
    await assertSucceeds(addDoc(collection(as('dana'), 'users/dana/answers'), answer()))
    await assertFails(addDoc(collection(as('omer'), 'users/dana/answers'), answer()))
    await assertFails(updateDoc(doc(as('dana'), 'users/dana/answers/1'), { correct: false }))
  })
  it('אפשר לצרף את הסעיפים ואת מזהה המבחן, במידה', async () => {
    const answers = collection(as('dana'), 'users/dana/answers')
    const part = { value: null, expected: 10, correct: false, hint: false }
    await assertSucceeds(addDoc(answers, { ...answer(), parts: [part, part], exam: 'e1' }))
    await assertFails(addDoc(answers, { ...answer(), parts: Array(11).fill(part) }))
    await assertFails(addDoc(answers, { ...answer(), parts: 'x' }))
    await assertFails(addDoc(answers, { ...answer(), exam: 'x'.repeat(41) }))
  })
})

describe('פניות', () => {
  it('שולחים רק בשם עצמך ולכיתה שלך', async () => {
    await assertSucceeds(addDoc(collection(as('dana'), 'inquiries'), inquiry('dana', 'a')))
    await assertFails(addDoc(collection(as('dana'), 'inquiries'), inquiry('omer', 'a')))
    await assertFails(addDoc(collection(as('dana'), 'inquiries'), inquiry('dana', 'b')))
    await assertFails(addDoc(collection(as('dana'), 'inquiries'), { ...inquiry('dana', 'a'), text: '' }))
  })
  it('רק השולח וצוות האתר קוראים, ולא מורה של הכיתה', async () => {
    await assertSucceeds(getDocs(query(collection(as('dana'), 'inquiries'), where('uid', '==', 'dana'))))
    await assertFails(getDoc(doc(as('omer'), 'inquiries/dana1')))
    await assertFails(getDocs(query(collection(as('teacher'), 'inquiries'), where('classId', '==', 'a'))))
    await assertFails(getDoc(doc(as('teacher'), 'inquiries/dana1')))
    await assertSucceeds(getDocs(collection(as(OWNER_UID), 'inquiries')))
    await assertFails(getDocs(collection(as('head'), 'inquiries')))
  })
  it('תלמיד לא מסמן פנייה כנענתה ולא מתחזה למנהל', async () => {
    const reply = { uid: 'dana', name: 'dana', text: 'שלום', at: serverTimestamp() }
    const replies = (uid: string) => collection(as(uid), 'inquiries/dana1/replies')
    await assertFails(updateDoc(doc(as('dana'), 'inquiries/dana1'), { status: 'answered' }))
    await assertSucceeds(updateDoc(doc(as('dana'), 'inquiries/dana1'), { ownerSeen: true, status: 'new' }))
    await assertFails(addDoc(replies('dana'), { ...reply, fromAdmin: true }))
    await assertSucceeds(addDoc(replies('dana'), { ...reply, fromAdmin: false }))
    await assertFails(addDoc(replies('omer'), { ...reply, uid: 'omer', fromAdmin: false }))
    await assertFails(addDoc(replies('teacher'), { ...reply, uid: 'teacher', fromAdmin: true }))
    await assertSucceeds(addDoc(replies(OWNER_UID), { ...reply, uid: OWNER_UID, fromAdmin: true }))
    await assertSucceeds(updateDoc(doc(as(OWNER_UID), 'inquiries/dana1'), { status: 'answered', ownerSeen: false }))
    await assertFails(updateDoc(doc(as(OWNER_UID), 'inquiries/dana1'), { text: 'שיניתי' }))
  })
})

describe('יציאה מכיתה', () => {
  const me = () => doc(as('dana'), 'users/dana')
  it('לא עוברים ישירות מכיתה לכיתה, רק אחרי יציאה', async () => {
    await assertFails(updateDoc(me(), { classId: 'b', joinCode: 'CODEBBBB' }))
    await assertFails(updateDoc(me(), { classId: null }))
    await assertSucceeds(updateDoc(me(), { classId: null, joinCode: null }))
    await assertSucceeds(
      setDoc(doc(as('dana'), 'joinRequests/dana'), {
        classId: 'b',
        className: 'כיתה ב',
        code: 'CODEBBBB',
        name: 'dana',
        email: email('dana'),
        photo: null,
        status: 'waiting',
        at: serverTimestamp(),
      }),
    )
  })
})

describe('מנהלים והודעות', () => {
  const personal = (from: string, to: string, classId: string | null) => ({
    ...inquiry(to, classId),
    from: { uid: from, name: from },
    type: 'personal',
    status: 'answered',
    ownerSeen: false,
  })
  const inquiries = (uid: string) => collection(as(uid), 'inquiries')
  const news = (from: string, classId: string) => ({ classId, uid: from, name: from, text: 'שלום', at: serverTimestamp() })

  it('כל אחד פונה לצוות האתר, גם מורה ומנהל', async () => {
    await assertSucceeds(addDoc(inquiries('dana'), inquiry('dana', 'a')))
    await assertSucceeds(addDoc(inquiries('teacher'), inquiry('teacher', 'a')))
    await assertSucceeds(addDoc(inquiries('head'), inquiry('head', null)))
  })
  it('האתר לא פותח שיחה עם אף אחד: רק עונים למי שכתב', async () => {
    for (const from of ['teacher', 'head', 'omer']) await assertFails(addDoc(inquiries(from), personal(from, 'dana', 'a')))
  })
  it('התלמיד קורא את ההודעה הפרטית ועונה בה', async () => {
    await env.withSecurityRulesDisabled((c) =>
      setDoc(doc(c.firestore(), 'inquiries/p'), { ...personal('teacher', 'dana', 'a'), createdAt: new Date(0), updatedAt: new Date(0) }),
    )
    await assertSucceeds(getDoc(doc(as('dana'), 'inquiries/p')))
    await assertFails(getDoc(doc(as('omer'), 'inquiries/p')))
    await assertSucceeds(updateDoc(doc(as('dana'), 'inquiries/p'), { ownerSeen: true }))
    await assertSucceeds(
      addDoc(collection(as('dana'), 'inquiries/p/replies'), { uid: 'dana', name: 'dana', fromAdmin: false, text: 'תודה', at: serverTimestamp() }),
    )
    await assertSucceeds(updateDoc(doc(as('dana'), 'inquiries/p'), { status: 'new' }))
  })
  it('רק מנהל שולח הודעה לכיתה, ורק הכיתה קוראת', async () => {
    await assertSucceeds(setDoc(doc(as('teacher'), 'news/1'), news('teacher', 'a')))
    await assertSucceeds(setDoc(doc(as('head'), 'news/2'), news('head', 'b')))
    await assertFails(setDoc(doc(as('teacher'), 'news/3'), news('teacher', 'b')))
    await assertFails(setDoc(doc(as('dana'), 'news/4'), news('dana', 'a')))
    const of = (uid: string, classId: string) => getDocs(query(collection(as(uid), 'news'), where('classId', '==', classId)))
    await assertSucceeds(of('dana', 'a'))
    await assertSucceeds(of('teacher', 'a'))
    await assertFails(of('noa', 'a'))
    await assertFails(getDocs(collection(as(OWNER_UID), 'news')))
    await assertFails(deleteDoc(doc(as('dana'), 'news/1')))
    await assertSucceeds(deleteDoc(doc(as('teacher'), 'news/1')))
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { newsSeen: serverTimestamp() }))
  })
})

describe('סימונים ו־g של המורה', () => {
  const at = (uid: string) => doc(as(uid), 'classes/a')
  it('רק המנהלים של הכיתה קובעים סימונים, ורק מה שמוכר', async () => {
    await assertSucceeds(updateDoc(at('teacher'), { 'notation.net': 'R' }))
    await assertSucceeds(updateDoc(at('head'), { 'notation.angle': 'α' }))
    await assertSucceeds(getDoc(at('dana')))
    await assertFails(updateDoc(at('dana'), { 'notation.net': 'ΣF' }))
    await assertFails(updateDoc(at('teacher'), { 'notation.other': 'x' }))
    await assertFails(updateDoc(at('teacher'), { 'notation.net': 'x'.repeat(61) }))
    await assertFails(updateDoc(at('teacher'), { notation: 'R' }))
  })
  it('g של מבחן הוא אחד מהערכים המוכרים, ולא משתנה אחרי השליחה', async () => {
    const exam = (g: number) => ({ title: 'מבחן', minutes: 30, count: 1, opens: null, due: null, createdAt: serverTimestamp(), g })
    const of = (id: string) => doc(as('teacher'), `classes/a/exams/${id}`)
    await assertSucceeds(setDoc(of('g'), exam(9.81)))
    await assertFails(setDoc(of('h'), exam(3)))
    await assertFails(updateDoc(of('g'), { g: 10 }))
  })
})

describe('ציר לימוד', () => {
  const plan = { on: true, opens: { 'velocity-1': '2026-12-23' } }
  const at = (uid: string, classId = 'a') => doc(as(uid), `classes/${classId}`)
  it('רק המנהלים של הכיתה קובעים, והכיתה קוראת', async () => {
    await assertSucceeds(updateDoc(at('teacher'), { plan }))
    await assertSucceeds(updateDoc(at('teacher'), { 'plan.opens.velocity-2': '2027-01-01' }))
    await assertSucceeds(updateDoc(at('head'), { 'plan.on': false }))
    await assertSucceeds(getDoc(at('dana')))
    await assertFails(updateDoc(at('dana'), { plan }))
    await assertFails(updateDoc(at('teacher', 'b'), { plan }))
  })
  it('מנהל כיתה לא משנה שום דבר אחר, והציר חייב להיות תקין', async () => {
    await assertFails(updateDoc(at('teacher'), { plan, name: 'שם אחר' }))
    await assertFails(updateDoc(at('teacher'), { plan: { on: 'yes', opens: {} } }))
    await assertFails(updateDoc(at('head'), { plan: { ...plan, extra: 1 } }))
    await assertFails(updateDoc(at('teacher'), { 'plan.story': 'no' }))
  })
  it('סיפור וחזרה יומית נשמרים גם בכיתה שאין לה ציר', async () => {
    await assertSucceeds(updateDoc(at('teacher'), { 'plan.story': false }))
    await assertSucceeds(updateDoc(at('teacher'), { 'plan.daily': false }))
    await assertFails(updateDoc(at('dana'), { 'plan.story': true }))
    await assertFails(updateDoc(at('teacher', 'b'), { 'plan.story': false }))
  })
  it('כל אחד שומר את החזרה היומית שלו בלבד', async () => {
    const daily = { day: '2026-12-23', questions: [], results: [2] }
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { daily }))
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { daily: { ...daily, streak: 3 } }))
    await assertFails(updateDoc(doc(as('omer'), 'users/dana'), { daily }))
    await assertFails(updateDoc(doc(as('dana'), 'users/dana'), { daily: { ...daily, more: 1 } }))
  })
})

describe('מנהל של כמה כיתות', () => {
  const of = (uid: string, name: string, classIds: string[]) => getDocs(query(collection(as(uid), name), where('classId', 'in', classIds)))
  beforeEach(() => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'roles/new'), { role: 'class', classIds: ['a', 'b'] })))
  it('רואה את כל הכיתות שלו, ורק אותן', async () => {
    for (const name of ['users', 'news']) await assertSucceeds(of('new', name, ['a', 'b']))
    await assertFails(of('new', 'inquiries', ['a', 'b']))
    await assertSucceeds(getDoc(doc(as('new'), 'classes/a')))
    await assertSucceeds(getDoc(doc(as('new'), 'classes/b')))
    await assertFails(getDocs(collection(as('new'), 'users')))
    await assertFails(getDocs(collection(as('new'), 'classes')))
    await assertFails(of('new', 'users', ['a', 'c']))
    await assertFails(of('teacher', 'users', ['a', 'b']))
    await assertSucceeds(of('teacher', 'users', ['a']))
  })
  it('קובע ציר לכל כיתה שלו, ולא ממנה אחרים', async () => {
    const plan = { on: true, opens: {} }
    await assertSucceeds(updateDoc(doc(as('new'), 'classes/a'), { plan }))
    await assertSucceeds(updateDoc(doc(as('new'), 'classes/b'), { plan }))
    await assertFails(setDoc(doc(as('new'), 'roles/dana'), { role: 'class', classIds: ['a'] }))
    await assertFails(setDoc(doc(as('new'), 'roles/new'), { role: 'class', classIds: ['a', 'b', 'c'] }))
  })
  it('מנהל כיתה אחת שלומד בכיתה אחרת קורא את ההודעות של שתיהן', async () => {
    await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'roles/noa'), { role: 'class', classIds: ['a'] }))
    await assertSucceeds(of('noa', 'news', ['a', 'b']))
    await assertFails(getDoc(doc(as('noa'), 'classes/c')))
  })
  it('מוריד מהרשימה שלו כיתה, ולא מוסיף', async () => {
    const mine = doc(as('new'), 'roles/new')
    await assertFails(setDoc(mine, { role: 'class', classIds: ['a', 'c'] }))
    await assertSucceeds(setDoc(mine, { role: 'class', classIds: ['a'] }))
    await assertFails(of('new', 'users', ['b']))
    await assertSucceeds(deleteDoc(mine))
    await assertFails(of('new', 'users', ['a']))
  })
})

describe('פעילות יומית', () => {
  const day = (uid: string, of: string, id = '2026-12-23') => doc(as(uid), `users/${of}/days/${id}`)
  const hours = { 17: { minutes: increment(2), answered: increment(1) } }
  it('כל אחד כותב רק את שלו, והיא מצטברת', async () => {
    await assertSucceeds(setDoc(day('dana', 'dana'), { hours }, { merge: true }))
    await assertSucceeds(setDoc(day('dana', 'dana'), { hours }, { merge: true }))
    expect((await getDoc(day('dana', 'dana'))).data()).toEqual({ hours: { 17: { minutes: 4, answered: 2 } } })
    await assertFails(setDoc(day('omer', 'dana'), { hours }, { merge: true }))
    await assertFails(setDoc(day('dana', 'dana', 'today'), { hours }))
    await assertFails(setDoc(day('dana', 'dana'), { hours, more: 1 }))
  })
  it('רואים אותה התלמיד והמנהלים שלו, ולא הכיתה', async () => {
    const list = (uid: string, of: string) => getDocs(query(collection(as(uid), `users/${of}/days`), where(documentId(), '>=', '2026-12-17')))
    await assertSucceeds(list('dana', 'dana'))
    await assertSucceeds(list('teacher', 'dana'))
    await assertSucceeds(list('head', 'dana'))
    await assertFails(list('omer', 'dana'))
    await assertFails(list('teacher', 'noa'))
    await assertSucceeds(deleteDoc(day('dana', 'dana')))
  })
})

describe("צ'אט", () => {
  it('מורה כותב כמורה, ותלמיד לא יכול להתחזות', async () => {
    const say = (uid: string, path: string, fromAdmin: boolean) =>
      addDoc(collection(as(uid), path), { uid, name: uid, fromAdmin, kind: 'text', text: 'שלום', at: serverTimestamp() })
    await assertSucceeds(say('head', 'classes/a/chat', true))
    await assertFails(say('head', 'classes/a/chat', false))
    await assertFails(say(OWNER_UID, 'classes/a/chat', false))
    await assertFails(say('dana', 'classes/a/chat', true))
    await assertFails(say('teacher', 'classes/a/chat', false))
  })
  const text = (uid: string, fromAdmin = false) => ({ uid, name: uid, fromAdmin, kind: 'text', text: 'שלום', at: serverTimestamp() })
  const poll = (uid: string, fromAdmin = true) => ({ ...text(uid, fromAdmin), kind: 'poll', options: ['כן', 'לא'], closed: false })
  const ROOM = 'classes/a/chat'
  const DANA = 'classes/a/private/dana/chat'
  const say = (uid: string, path: string, data: object) => addDoc(collection(as(uid), path), data)
  const read = (uid: string, path: string) => getDocs(query(collection(as(uid), path), orderBy('at', 'desc'), limit(40)))
  /** הודעה עם קובץ, כמו שהאתר שולח */
  const sendFile = (uid: string, path: string, message: object, file: object) => {
    const db = as(uid)
    const ref = doc(collection(db, path))
    const batch = writeBatch(db)
    batch.set(ref, message)
    batch.set(doc(ref, 'files', 'file'), file)
    return batch.commit().then(() => ref.path)
  }
  const image = (uid: string) => ({ ...text(uid), kind: 'image', text: '', size: [800, 600] })
  const jpeg = (bytes = 100) => ({ type: 'image/jpeg', data: Bytes.fromUint8Array(new Uint8Array(bytes)) })

  it('כל הכיתה והמורה כותבים וקוראים, ואף אחד אחר לא', async () => {
    for (const uid of ['dana', 'omer']) await assertSucceeds(say(uid, ROOM, text(uid)))
    for (const uid of ['teacher', 'head']) await assertSucceeds(say(uid, ROOM, text(uid, true)))
    for (const uid of ['dana', 'omer', 'teacher', 'head']) await assertSucceeds(read(uid, ROOM))
    for (const uid of ['noa', 'new']) {
      await assertFails(say(uid, ROOM, text(uid)))
      await assertFails(read(uid, ROOM))
    }
    await assertFails(getDocs(collection(anonymous(), ROOM)))
  })
  it('אי אפשר להתחזות', async () => {
    await assertFails(say('dana', ROOM, text('omer')))
    await assertFails(say('dana', ROOM, { ...text('dana'), name: 'teacher' }))
    await assertFails(say('dana', ROOM, text('dana', true)))
    await assertFails(say('dana', ROOM, { ...text('dana'), at: new Date(0) }))
    await assertFails(say('dana', ROOM, { ...text('dana'), text: '' }))
    await assertFails(say('dana', ROOM, { ...text('dana'), more: 1 }))
  })
  it('מתייגים רק בצ\'אט הכיתתי, ו״כולם״ רק מורה', async () => {
    const tag = (uid: string, mentions: unknown, fromAdmin = false) => ({ ...text(uid, fromAdmin), mentions })
    await assertSucceeds(say('dana', ROOM, tag('dana', { omer: 'omer', teacher: 'המורה' })))
    await assertSucceeds(say('teacher', ROOM, tag('teacher', { all: 'כולם' }, true)))
    await assertFails(say('dana', ROOM, tag('dana', { all: 'כולם' })))
    await assertFails(say('dana', ROOM, tag('dana', {})))
    await assertFails(say('dana', ROOM, tag('dana', ['omer'])))
    await assertFails(say('dana', ROOM, tag('dana', Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`u${i}`, 'x'])))))
    await assertFails(say('dana', DANA, tag('dana', { teacher: 'המורה' })))
  })
  it('שיחה פרטית רואים רק התלמיד ומנהלי הכיתה', async () => {
    await assertSucceeds(say('dana', DANA, text('dana')))
    await assertSucceeds(say('teacher', DANA, text('teacher', true)))
    for (const uid of ['dana', 'teacher', 'head']) await assertSucceeds(read(uid, DANA))
    for (const uid of ['omer', 'noa', 'new']) {
      await assertFails(read(uid, DANA))
      await assertFails(say(uid, DANA, text(uid)))
      await assertFails(getDoc(doc(as(uid), 'classes/a/private/dana')))
    }
    await assertFails(getDocs(collection(as('omer'), 'classes/a/private')))
    await assertSucceeds(getDocs(collection(as('teacher'), 'classes/a/private')))
    // תלמיד של כיתה אחרת
    await assertFails(say('teacher', 'classes/a/private/noa/chat', text('teacher', true)))
    await assertFails(say('noa', 'classes/a/private/noa/chat', text('noa')))
  })
  it('תגובה באימוג\'י: כל אחד רק את שלו, ורק מי שבשיחה', async () => {
    const sent = await say('dana', ROOM, text('dana'))
    const secret = await say('dana', DANA, text('dana'))
    const on = (uid: string, path: string, data: object) => updateDoc(doc(as(uid), path), data)
    const like = (uid: string, emoji = '👍') => ({ [`reactions.${uid}`]: { emoji, name: uid } })
    await assertSucceeds(on('omer', sent.path, like('omer')))
    await assertSucceeds(on('teacher', sent.path, like('teacher', '❤️')))
    await assertSucceeds(on('omer', sent.path, like('omer', '😂')))
    await assertSucceeds(on('teacher', secret.path, like('teacher')))
    // בשם מישהו אחר, מחיקה של של אחר, שינוי טקסט יחד עם תגובה, ומי שלא בשיחה
    await assertFails(on('omer', sent.path, like('dana')))
    await assertFails(on('omer', sent.path, { 'reactions.teacher': deleteField() }))
    await assertFails(on('omer', sent.path, { ...like('omer'), text: 'אחר' }))
    await assertFails(on('omer', sent.path, { 'reactions.omer': { emoji: '👍', name: 'dana' } }))
    await assertFails(on('omer', sent.path, like('omer', 'x'.repeat(17))))
    await assertFails(on('noa', sent.path, like('noa')))
    await assertFails(on('omer', secret.path, like('omer')))
    await assertSucceeds(getDocs(query(collection(as('omer'), ROOM), where(new FieldPath('reactions', 'omer', 'emoji'), '>', ''))))
    await assertSucceeds(on('omer', sent.path, { 'reactions.omer': deleteField() }))
  })
  it('סימוני קריאה: כל אחד כותב רק את שלו, ורק מי שבשיחה קורא', async () => {
    const at = (uid: string, room: string) => doc(as(uid), `classes/a/receipts/${room}`)
    const mine = (uid: string, name = uid) => ({ [uid]: { name, read: { 5: serverTimestamp() } } })
    const mark = (uid: string, room: string, data: object) => setDoc(at(uid, room), data, { merge: true })
    await assertSucceeds(mark('dana', 'class', mine('dana')))
    await assertSucceeds(mark('omer', 'class', mine('omer')))
    await assertSucceeds(mark('teacher', 'class', mine('teacher')))
    await assertSucceeds(getDoc(at('omer', 'class')))
    await assertFails(mark('omer', 'class', mine('dana')))
    await assertFails(mark('omer', 'class', mine('omer', 'dana')))
    await assertFails(mark('noa', 'class', mine('noa')))
    await assertFails(getDoc(at('noa', 'class')))
    await assertFails(deleteDoc(at('dana', 'class')))
    await assertSucceeds(mark('dana', 'dana', mine('dana')))
    await assertSucceeds(mark('teacher', 'dana', mine('teacher')))
    await assertFails(mark('omer', 'dana', mine('omer')))
    await assertFails(getDoc(at('omer', 'dana')))
    await assertSucceeds(updateDoc(at('omer', 'class'), { omer: deleteField() }))
    await assertSucceeds(deleteDoc(at('dana', 'dana')))
  })
  it('סימון השיחה: שם התלמיד ומי כתב אחרון, בלי תוכן', async () => {
    const thread = (uid: string) => doc(as(uid), 'classes/a/private/dana')
    const mark = (fromAdmin: boolean) => ({ name: 'dana', fromAdmin, at: serverTimestamp() })
    await assertSucceeds(setDoc(thread('dana'), mark(false)))
    await assertSucceeds(setDoc(thread('teacher'), mark(true)))
    await assertFails(setDoc(thread('dana'), mark(true)))
    await assertFails(setDoc(thread('omer'), mark(false)))
    await assertFails(setDoc(thread('dana'), { ...mark(false), text: 'תוכן' }))
  })
  it('תמונה והקלטה נשמרות עם ההודעה, ורק מי שבשיחה פותח אותן', async () => {
    const shared = await assertSucceeds(sendFile('dana', ROOM, image('dana'), jpeg()))
    await assertSucceeds(getDoc(doc(as('omer'), `${shared}/files/file`)))
    await assertFails(getDoc(doc(as('noa'), `${shared}/files/file`)))
    const secret = await assertSucceeds(sendFile('dana', DANA, image('dana'), jpeg()))
    await assertSucceeds(getDoc(doc(as('teacher'), `${secret}/files/file`)))
    await assertFails(getDoc(doc(as('omer'), `${secret}/files/file`)))
    const voice = { ...text('dana'), kind: 'voice', text: '', seconds: 12 }
    await assertSucceeds(sendFile('dana', DANA, voice, { ...jpeg(), type: 'audio/webm' }))
    await assertFails(sendFile('dana', DANA, voice, jpeg()))
    await assertFails(sendFile('dana', ROOM, image('dana'), { ...jpeg(), type: 'text/html' }))
    await assertFails(sendFile('dana', ROOM, image('dana'), jpeg(900_001)))
    await assertFails(sendFile('dana', ROOM, text('dana'), jpeg()))
    // להחליף קובץ בהודעה של מישהו אחר
    await assertFails(setDoc(doc(as('omer'), `${shared}/files/file`), jpeg()))
  })
  it('סקר יוצר רק המורה, ובצ׳אט הכיתתי בלבד', async () => {
    await assertSucceeds(say('teacher', ROOM, poll('teacher')))
    await assertFails(say('dana', ROOM, poll('dana', false)))
    await assertFails(say('dana', ROOM, poll('dana')))
    await assertFails(say('teacher', DANA, poll('teacher')))
    await assertFails(say('teacher', ROOM, { ...poll('teacher'), options: ['אחת'] }))
  })
  it('קישור עזרה שולח כל תלמיד, ופותחים אותו רק בכיתה או בשיחה הפרטית', async () => {
    const question = { from: 'story', subtopicId: 'velocity-1', templateId: 'velocity-1-speed', seed: 0, numbers: { distance: 300 }, g: 9.81, part: 1 }
    const help = (uid: string, more: object = {}) => ({ ...text(uid), kind: 'question', text: '', question, ...more })
    const shared = (await assertSucceeds(say('dana', ROOM, help('dana', { text: 'למה מחלקים?' })))).path
    for (const uid of ['omer', 'teacher']) await assertSucceeds(getDoc(doc(as(uid), shared)))
    for (const uid of ['noa', 'new']) await assertFails(getDoc(doc(as(uid), shared)))
    const secret = (await assertSucceeds(say('dana', DANA, help('dana')))).path
    await assertSucceeds(getDoc(doc(as('teacher'), secret)))
    await assertFails(getDoc(doc(as('omer'), secret)))
    const { part: _, ...whole } = question
    for (const good of [whole, { from: 'task', id: 't1', at: 3, g: 10 }, { from: 'exam', id: 'e1', at: 0, g: 9.8 }, { from: 'concept', id: 'race-halves' }])
      await assertSucceeds(say('dana', ROOM, help('dana', { question: good })))
    for (const bad of ['https://example.com', { ...question, url: 'https://example.com' }, { ...question, g: 3 }, { ...question, part: -1 }, { from: 'task', id: 't1', at: 99, g: 10 }, { from: 'concept' }, { from: 'else', id: 'a' }])
      await assertFails(say('dana', ROOM, help('dana', { question: bad })))
    await assertFails(say('dana', ROOM, { ...text('dana'), question }))
    await assertFails(say('dana', ROOM, { ...text('dana'), kind: 'question' }))
    await assertFails(say('noa', ROOM, help('noa')))
  })
  it('כל אחד מצביע פעם אחת בשם עצמו, ולא אחרי שהסקר נסגר', async () => {
    const id = (await say('teacher', ROOM, poll('teacher'))).path
    const cast = (uid: string, of: string, choice: number) => setDoc(doc(as(uid), `${id}/votes/${of}`), { name: of, choice })
    await assertSucceeds(cast('dana', 'dana', 0))
    await assertSucceeds(cast('dana', 'dana', 1))
    await assertFails(cast('dana', 'omer', 0))
    await assertFails(cast('dana', 'dana', 2))
    await assertFails(cast('noa', 'noa', 0))
    await assertSucceeds(getDocs(collection(as('omer'), `${id}/votes`)))
    await assertFails(getDocs(collection(as('noa'), `${id}/votes`)))
    await assertFails(updateDoc(doc(as('dana'), id), { closed: true }))
    await assertFails(updateDoc(doc(as('teacher'), id), { text: 'שאלה אחרת' }))
    await assertSucceeds(updateDoc(doc(as('teacher'), id), { closed: true }))
    await assertFails(cast('omer', 'omer', 0))
  })
  it('מוחקים את שלך, והמורה מוחק הכול', async () => {
    const mine = (await say('dana', ROOM, text('dana'))).path
    const other = (await say('dana', ROOM, text('dana'))).path
    await assertFails(updateDoc(doc(as('dana'), mine), { text: 'אחרת' }))
    await assertFails(deleteDoc(doc(as('omer'), mine)))
    await assertSucceeds(deleteDoc(doc(as('dana'), mine)))
    await assertSucceeds(deleteDoc(doc(as('teacher'), other)))
    // תמונה נמחקת יחד עם הקובץ שלה
    const picture = await sendFile('dana', ROOM, image('dana'), jpeg())
    const db = as('dana')
    const batch = writeBatch(db)
    batch.delete(doc(db, `${picture}/files/file`))
    batch.delete(doc(db, picture))
    await assertSucceeds(batch.commit())
  })
  it('אחרי יציאה מהכיתה לא קוראים, אבל אפשר למחוק את מה שכתבת', async () => {
    await say('dana', ROOM, text('dana'))
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { classId: null, joinCode: null }))
    await assertFails(read('dana', ROOM))
    const mine = await assertSucceeds(getDocs(query(collection(as('dana'), ROOM), where('uid', '==', 'dana'))))
    await assertSucceeds(deleteDoc(doc(as('dana'), mine.docs[0]!.ref.path)))
  })
  /** הודעה שנשלחה לפני כך וכך דקות */
  const past = (path: string, minutes: number, data: object) =>
    env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), path), { ...data, at: new Date(Date.now() - minutes * 60_000) }))
  it('עורכים רק טקסט שכתבת, עד רבע שעה, ומסומן שנערך', async () => {
    const edit = (uid: string, path: string, data: object = { text: 'אחרת', edited: true }) => updateDoc(doc(as(uid), path), data)
    for (const room of [ROOM, DANA]) {
      await past(`${room}/new`, 14, text('dana'))
      await past(`${room}/old`, 16, text('dana'))
      await assertFails(edit('dana', `${room}/new`, { text: 'אחרת' }))
      await assertFails(edit('dana', `${room}/new`, { text: '', edited: true }))
      await assertFails(edit('dana', `${room}/new`, { text: 'אחרת', edited: true, at: serverTimestamp() }))
      await assertFails(edit('teacher', `${room}/new`))
      await assertFails(edit('omer', `${room}/new`))
      await assertFails(edit('dana', `${room}/old`))
      await assertSucceeds(edit('dana', `${room}/new`))
    }
    await past(`${ROOM}/poll`, 1, poll('teacher'))
    await assertFails(edit('teacher', `${ROOM}/poll`))
    await past(`${DANA}/answer`, 1, text('teacher', true))
    await assertFails(edit('dana', `${DANA}/answer`))
    await assertSucceeds(edit('teacher', `${DANA}/answer`))
  })
  it('מוחקים את שלך עד שעה, ואחרי יציאה מהכיתה הכול', async () => {
    const remove = (uid: string, path: string) => deleteDoc(doc(as(uid), path))
    for (const room of [ROOM, DANA]) {
      await past(`${room}/new`, 59, text('dana'))
      await past(`${room}/old`, 61, text('dana'))
      await past(`${room}/older`, 5000, text('dana'))
      await assertSucceeds(remove('dana', `${room}/new`))
      await assertFails(remove('dana', `${room}/old`))
      await assertSucceeds(remove('teacher', `${room}/old`))
    }
    await past(`${DANA}/answer`, 1, text('teacher', true))
    await assertFails(remove('dana', `${DANA}/answer`))
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { classId: null, joinCode: null }))
    for (const path of [`${ROOM}/older`, `${DANA}/older`, `${DANA}/answer`]) await assertSucceeds(remove('dana', path))
  })
  it('בתגובה נשמר רק המזהה של ההודעה', async () => {
    await assertSucceeds(say('dana', ROOM, { ...text('dana'), reply: 'abc123' }))
    await assertSucceeds(say('teacher', DANA, { ...text('teacher', true), reply: 'abc123' }))
    for (const reply of ['', 'a/b', 7, { id: 'abc' }]) await assertFails(say('dana', ROOM, { ...text('dana'), reply }))
    await assertFails(say('dana', ROOM, { ...text('dana'), edited: true }))
  })
  it('כל אחד שומר מה כבר קרא', async () => {
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { 'chatSeen.a': serverTimestamp() }))
    await assertFails(updateDoc(doc(as('omer'), 'users/dana'), { 'chatSeen.a': serverTimestamp() }))
  })
  it('תמונה והקלטה נמחקות אחרי שבועיים, בידי כל מי שבשיחה', async () => {
    const days = (n: number) => new Date(Date.now() - n * 86_400_000)
    const put = (path: string, at: Date, kind = 'image') =>
      env.withSecurityRulesDisabled(async (c) => {
        await setDoc(doc(c.firestore(), path), { ...image('dana'), kind, at })
        await setDoc(doc(c.firestore(), `${path}/files/file`), jpeg())
      })
    await put(`${ROOM}/old`, days(15))
    await put(`${ROOM}/new`, days(13))
    await put(`${DANA}/old`, days(15), 'voice')
    await put(`${ROOM}/words`, days(100), 'text')
    const remove = (uid: string, path: string) => {
      const db = as(uid)
      const batch = writeBatch(db)
      batch.delete(doc(db, `${path}/files/file`))
      batch.delete(doc(db, path))
      return batch.commit()
    }
    // אחרי שבועיים גם אי אפשר לפתוח את הקובץ
    await assertFails(getDoc(doc(as('omer'), `${ROOM}/old/files/file`)))
    await assertSucceeds(getDoc(doc(as('omer'), `${ROOM}/new/files/file`)))
    await assertFails(remove('omer', `${ROOM}/new`))
    await assertFails(remove('noa', `${ROOM}/old`))
    await assertFails(remove('omer', `${DANA}/old`))
    await assertFails(deleteDoc(doc(as('omer'), `${ROOM}/words`)))
    await assertSucceeds(getDocs(query(collection(as('omer'), ROOM), where('kind', 'in', ['image', 'voice']))))
    await assertSucceeds(remove('omer', `${ROOM}/old`))
    await assertSucceeds(remove('teacher', `${DANA}/old`))
  })
})

describe('מטלות', () => {
  const task = () => ({ title: 'מטלה 1', items: [{ kind: 'site' }], due: null, createdAt: serverTimestamp() })
  const work = { tasks: { t1: { results: [2], misses: [{ question: 0, value: 3, at: 1 }] } }, last: 't1' }
  const give = (uid: string, change = {}) => setDoc(doc(as(uid), 'classes/a/tasks/t1'), { ...task(), ...change })

  it('רק מי שמנהל את הכיתה נותן מטלה ומוחק אותה', async () => {
    await assertFails(give('dana'))
    await assertSucceeds(give('teacher'))
    await assertFails(setDoc(doc(as('teacher'), 'classes/b/tasks/t1'), task()))
    await assertSucceeds(setDoc(doc(as('head'), 'classes/b/tasks/t1'), task()))
    await assertFails(updateDoc(doc(as('dana'), 'classes/a/tasks/t1'), { title: 'אחר' }))
    await assertFails(deleteDoc(doc(as('dana'), 'classes/a/tasks/t1')))
    await assertSucceeds(deleteDoc(doc(as('teacher'), 'classes/a/tasks/t1')))
  })
  it('מטלה חייבת שם, שאלות ותאריך תקין', async () => {
    await assertFails(give('teacher', { title: '' }))
    await assertFails(give('teacher', { items: [] }))
    await assertFails(give('teacher', { items: Array(31).fill({ kind: 'site' }) }))
    await assertFails(give('teacher', { due: 'מחר' }))
    await assertFails(give('teacher', { due: new Date(Date.now() - 60_000) }))
    await assertFails(give('teacher', { extra: 1 }))
    await assertSucceeds(give('teacher', { due: new Date(Date.now() + 3_600_000) }))
  })
  it('אפשר לכבות רמזים ונוסחאות במטלה', async () => {
    await assertFails(give('teacher', { noHints: 'כן' }))
    await assertFails(give('teacher', { noFormulas: false }))
    await assertSucceeds(give('teacher', { noHints: true, noFormulas: true }))
  })
  it('רק הכיתה רואה את המטלות שלה', async () => {
    const all = (uid: string) => getDocs(query(collection(as(uid), 'classes/a/tasks'), orderBy('createdAt', 'desc')))
    await assertSucceeds(all('dana'))
    await assertSucceeds(all('teacher'))
    await assertFails(all('noa'))
    await assertFails(all('new'))
  })
  it('תלמיד כותב רק את התשובות שלו, ורק הוא והמורה רואים אותן', async () => {
    const results = (uid: string, of: string, classId = 'a') => doc(as(uid), `classes/${classId}/taskResults/${of}`)
    await give('teacher')
    await assertSucceeds(setDoc(doc(as('teacher'), 'classes/a/tasks/t2'), task()))
    await assertSucceeds(getDoc(results('dana', 'dana')))
    await assertSucceeds(setDoc(results('dana', 'dana'), work, { merge: true }))
    await assertSucceeds(setDoc(results('dana', 'dana'), { tasks: { t2: work.tasks.t1 }, last: 't2' }, { merge: true }))
    await assertFails(setDoc(results('dana', 'omer'), work))
    await assertFails(setDoc(results('dana', 'dana', 'b'), work))
    await assertFails(setDoc(results('dana', 'dana'), { ...work, extra: 1 }))
    await assertFails(getDoc(results('omer', 'dana')))
    await assertFails(getDocs(collection(as('omer'), 'classes/a/taskResults')))
    await assertSucceeds(getDocs(collection(as('teacher'), 'classes/a/taskResults')))
    await assertFails(getDocs(collection(as('teacher'), 'classes/b/taskResults')))
    await assertFails(deleteDoc(results(OWNER_UID, 'dana')))
    // בתוך הכיתה אי אפשר למחוק ציון ולענות שוב
    await assertFails(deleteDoc(results('dana', 'dana')))
    await updateDoc(doc(as('dana'), 'users/dana'), { classId: null, joinCode: null })
    await assertSucceeds(deleteDoc(results('dana', 'dana')))
  })
  it('המורה מתקן ומאריך, בלי לשנות את מספר השאלות', async () => {
    await give('teacher')
    const ref = doc(as('teacher'), 'classes/a/tasks/t1')
    await assertSucceeds(updateDoc(ref, { title: 'אחר', due: new Date(Date.now() + 3_600_000) }))
    await assertSucceeds(updateDoc(ref, { items: [{ kind: 'own' }] }))
    await assertFails(updateDoc(ref, { items: [] }))
    await assertFails(updateDoc(ref, { due: new Date(Date.now() - 3_600_000) }))
    await assertFails(updateDoc(ref, { createdAt: new Date(0) }))
  })
  it('אחרי שהזמן נגמר אי אפשר לענות, וגם לא להסתיר איזו מטלה השתנתה', async () => {
    const mine = doc(as('dana'), 'classes/a/taskResults/dana')
    const one = work.tasks.t1
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'classes/a/tasks/old'), { ...task(), due: new Date(Date.now() - 600_000) })
      await setDoc(doc(context.firestore(), 'classes/a/tasks/open'), { ...task(), due: new Date(Date.now() + 600_000) })
    })
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'classes/a/tasks/later'), { ...task(), opens: new Date(Date.now() + 600_000) })
    })
    await assertFails(setDoc(mine, { tasks: { later: one }, last: 'later' }, { merge: true }))
    await assertSucceeds(setDoc(doc(as('teacher'), 'classes/a/tasks/timed'), { ...task(), opens: new Date(Date.now() + 600_000) }))
    await assertFails(setDoc(doc(as('teacher'), 'classes/a/tasks/wrong'), { ...task(), opens: 'מחר' }))
    await assertFails(setDoc(mine, { tasks: { old: one }, last: 'old' }, { merge: true }))
    await assertFails(setDoc(mine, { tasks: { old: one }, last: 'open' }, { merge: true }))
    await assertFails(setDoc(mine, { tasks: { old: one, open: one }, last: 'open' }, { merge: true }))
    await assertFails(setDoc(mine, { tasks: { none: one }, last: 'none' }, { merge: true }))
    await assertSucceeds(setDoc(mine, { tasks: { open: one }, last: 'open' }, { merge: true }))
    await assertFails(setDoc(mine, { tasks: { old: one }, last: 'old' }, { merge: true }))
  })
  it('הגדרות הבדיקה תקינות', async () => {
    await assertSucceeds(give('teacher', { askFirst: true, carried: 'deduct', tolerance: 2 }))
    await assertFails(setDoc(doc(as('teacher'), 'classes/a/tasks/bad'), { ...task(), carried: 'maybe' }))
    await assertFails(setDoc(doc(as('teacher'), 'classes/a/tasks/bad'), { ...task(), tolerance: 50 }))
    await assertFails(setDoc(doc(as('teacher'), 'classes/a/tasks/bad'), { ...task(), askFirst: false }))
  })
  it('המורה כותב ניקוד ותשובה לבקשה, והתלמיד לא יכול לכתוב אותם', async () => {
    const at = (uid: string) => doc(as(uid), 'classes/a/taskResults/dana')
    await give('teacher')
    await assertFails(setDoc(at('dana'), { ...work, marks: { t1: { 0: 1 } } }))
    await assertSucceeds(setDoc(at('dana'), work, { merge: true }))
    await assertSucceeds(updateDoc(at('teacher'), { 'marks.t1.0': 1, 'replies.t1': { asked: 1, turn: 1, ok: true } }))
    await assertFails(updateDoc(at('teacher'), { 'tasks.t1.results': [0] }))
    await assertFails(updateDoc(at('omer'), { 'marks.t1.0': 0 }))
    await assertFails(updateDoc(at('dana'), { 'replies.t1.turn': 5, last: 't1' }))
    // אחרי שהמורה כתב, התלמיד ממשיך לשמור כרגיל
    await assertSucceeds(setDoc(at('dana'), { tasks: { t1: { ...work.tasks.t1, asked: 2 } }, last: 't1' }, { merge: true }))
  })
  it('המורה מסמן שראה את הטעויות', async () => {
    await assertSucceeds(updateDoc(doc(as('teacher'), 'users/teacher'), { 'chatSeen.tasks_a': serverTimestamp() }))
  })
})

describe('מבחנים וציונים', () => {
  const exam = (change = {}) => ({ title: 'מבחן', minutes: 30, count: 1, opens: null, due: null, createdAt: serverTimestamp(), ...change })
  const E = 'classes/a/exams/e'
  const sheet = (uid: string, of = uid) => doc(as(uid), `${E}/sheets/${of}`)
  const start = () => ({ startedAt: serverTimestamp(), answers: {} })
  const seed = (path: string, data: object) => env.withSecurityRulesDisabled(async (c) => void (await setDoc(doc(c.firestore(), path), data)))
  const make = async (change = {}) => {
    await assertSucceeds(setDoc(doc(as('teacher'), E), exam(change)))
    await assertSucceeds(setDoc(doc(as('teacher'), `${E}/paper/items`), { items: [{ kind: 'own' }] }))
  }

  it('מספר השאלות לא גדול ממספר הסעיפים', async () => {
    await assertSucceeds(setDoc(doc(as('teacher'), 'classes/a/exams/q1'), exam({ count: 3, questions: 1 })))
    await assertFails(setDoc(doc(as('teacher'), 'classes/a/exams/q2'), exam({ count: 1, questions: 2 })))
  })
  it('השאלות נפתחות רק למי שהתחיל', async () => {
    await make()
    await assertFails(setDoc(doc(as('dana'), 'classes/a/exams/x'), exam()))
    await assertSucceeds(getDoc(doc(as('dana'), E)))
    await assertFails(getDoc(doc(as('noa'), E)))
    await assertFails(getDoc(doc(as('dana'), `${E}/paper/items`)))
    await assertSucceeds(setDoc(sheet('dana'), start()))
    await assertSucceeds(getDoc(doc(as('dana'), `${E}/paper/items`)))
    await assertFails(getDoc(doc(as('omer'), `${E}/paper/items`)))
  })
  it('אף תלמיד לא קורא תשובות או ציונים של אחר', async () => {
    await make()
    await assertSucceeds(setDoc(sheet('dana'), start()))
    await assertSucceeds(setDoc(sheet('omer'), start()))
    await assertFails(getDoc(sheet('omer', 'dana')))
    await assertFails(getDocs(collection(as('omer'), `${E}/sheets`)))
    await assertFails(updateDoc(sheet('omer', 'dana'), { answers: { 0: 1 } }))
    await assertFails(getDoc(sheet('noa', 'dana')))
    await assertSucceeds(getDocs(collection(as('teacher'), `${E}/sheets`)))
    await assertSucceeds(getDocs(collection(as('head'), `${E}/sheets`)))
    // גם אחרי שיוצאים מהכיתה
    await updateDoc(doc(as('omer'), 'users/omer'), { classId: null, joinCode: null })
    await assertFails(getDoc(sheet('omer', 'dana')))
    await assertFails(getDoc(doc(as('omer'), 'classes/a/taskResults/dana')))
  })
  it('אחרי ההגשה אין שינוי ואין התחלה מחדש', async () => {
    await make()
    await assertFails(setDoc(sheet('dana'), { startedAt: new Date(Date.now() + 3_600_000), answers: {} }))
    await assertSucceeds(setDoc(sheet('dana'), start()))
    await assertFails(setDoc(sheet('dana'), start()))
    await assertFails(deleteDoc(sheet('dana')))
    await assertSucceeds(updateDoc(sheet('dana'), { answers: { 0: 5 } }))
    await assertSucceeds(updateDoc(sheet('dana'), { answers: { 0: 6 }, submittedAt: serverTimestamp() }))
    await assertFails(updateDoc(sheet('dana'), { answers: { 0: 7 } }))
  })
  it('גרסאות, ערבוב ונעילה: רק ערכים תקינים', async () => {
    await make({ versions: 3, shuffle: true, lock: true, tolerance: 2, carried: 'deduct' })
    await assertFails(setDoc(doc(as('teacher'), 'classes/a/exams/v'), exam({ versions: 9 })))
    await assertFails(setDoc(sheet('dana'), { ...start(), version: 3 }))
    await assertFails(setDoc(sheet('dana'), { ...start(), version: -1 }))
    await assertSucceeds(setDoc(sheet('dana'), { ...start(), version: 2 }))
    await assertFails(updateDoc(sheet('dana'), { version: 0 }))
  })
  it('תשובה שננעלה לא משתנה', async () => {
    await make({ lock: true })
    await assertSucceeds(setDoc(sheet('dana'), start()))
    await assertSucceeds(updateDoc(sheet('dana'), { answers: { '0:v': 8 }, frozen: { '0:v': 8, '0:x': null } }))
    await assertFails(updateDoc(sheet('dana'), { frozen: { '0:v': 10, '0:x': null } }))
    await assertFails(updateDoc(sheet('dana'), { frozen: { '0:v': 8 } }))
    await assertSucceeds(updateDoc(sheet('dana'), { answers: { '0:v': 9, '1:v': 3 }, frozen: { '0:v': 8, '0:x': null, '1:v': 3 } }))
    await assertSucceeds(updateDoc(sheet('dana'), { answers: { '0:v': 9, '1:v': 4 } }))
  })
  it('כל תשובה נשמרת לבד, ולא דורסת את מה שנענה במכשיר אחר', async () => {
    await make({ lock: true })
    await assertSucceeds(setDoc(sheet('dana'), start()))
    const at = (id: string) => new FieldPath('answers', id)
    const lock = (id: string) => new FieldPath('frozen', id)
    await assertSucceeds(updateDoc(sheet('dana'), at('0:v'), 8))
    await assertSucceeds(updateDoc(sheet('dana'), at('1:v'), 3, at('2'), 4))
    await assertSucceeds(updateDoc(sheet('dana'), at('2'), deleteField(), lock('0:v'), 8, lock('0:x'), null))
    await assertFails(updateDoc(sheet('dana'), lock('0:v'), 9))
    await assertSucceeds(updateDoc(sheet('dana'), at('3'), 1, 'submittedAt', serverTimestamp()))
    expect((await getDoc(sheet('dana'))).data()).toMatchObject({ answers: { '0:v': 8, '1:v': 3, 3: 1 }, frozen: { '0:v': 8, '0:x': null } })
    await assertFails(updateDoc(sheet('dana'), at('1:v'), 5))
  })
  it('רק המורה קובע ניקוד ביד, גם אחרי ההגשה, ולא משנה תשובות', async () => {
    await make()
    await assertSucceeds(setDoc(sheet('dana'), start()))
    await assertFails(updateDoc(sheet('dana'), { marks: { 0: 1 } }))
    await assertSucceeds(updateDoc(sheet('dana'), { submittedAt: serverTimestamp() }))
    await assertSucceeds(updateDoc(sheet('teacher', 'dana'), { marks: { 0: 1 } }))
    await assertFails(updateDoc(sheet('teacher', 'dana'), { answers: { 0: 1 } }))
    await assertFails(updateDoc(sheet('omer', 'dana'), { marks: { 0: 0 } }))
  })
  it('הזמן נאכף בשרת', async () => {
    await make({ opens: new Date(Date.now() + 3_600_000) })
    await assertFails(setDoc(sheet('dana'), start()))
    await seed(E, exam({ createdAt: new Date(), due: new Date(Date.now() - 600_000) }))
    await assertFails(setDoc(sheet('dana'), start()))
    await seed(E, exam({ createdAt: new Date() }))
    await seed(`${E}/sheets/dana`, { startedAt: new Date(Date.now() - 40 * 60_000), answers: {} })
    await assertFails(updateDoc(sheet('dana'), { answers: { 0: 5 } }))
  })
  it('תמונה בשאלה: רק מנהל מעלה, ואין רשימה', async () => {
    const image = (uid: string) => ({ uid, type: 'image/jpeg', data: Bytes.fromUint8Array(new Uint8Array([1])) })
    await assertFails(setDoc(doc(as('dana'), 'taskImages/i'), image('dana')))
    await assertSucceeds(setDoc(doc(as('teacher'), 'taskImages/i'), image('teacher')))
    await assertSucceeds(getDoc(doc(as('dana'), 'taskImages/i')))
    await assertFails(getDoc(doc(anonymous(), 'taskImages/i')))
    await assertFails(getDocs(collection(as('dana'), 'taskImages')))
  })
})

describe('הסבר ודף פתרון', () => {
  const E = 'classes/a/exams/e'
  const T = 'classes/a/tasks/t'
  const seed = (path: string, data: object) => env.withSecurityRulesDisabled(async (c) => void (await setDoc(doc(c.firestore(), path), data)))
  const chunk = (uid: string, change = {}) => ({ uid, work: 'e', kind: 'exam', slot: '00', group: '1-00', part: 0, parts: 1, type: 'application/pdf', order: 1, data: Bytes.fromUint8Array(new Uint8Array([37, 80, 68, 70])), at: serverTimestamp(), ...change })
  const file = (by: string, id: string) => doc(as(by), `classes/a/solutions/${id}`)
  const mine = (by: string, uid: string) => getDocs(query(collection(as(by), 'classes/a/solutions'), where('work', '==', 'e'), where('uid', '==', uid)))
  beforeEach(async () => {
    await seed(E, { title: 'מבחן', minutes: 30, count: 1, opens: null, due: null, createdAt: new Date() })
    await seed(T, { title: 'מטלה', items: [{}], due: null, createdAt: new Date() })
    await seed(`${E}/sheets/dana`, { startedAt: new Date(), answers: {} })
  })

  it('התלמיד מעלה למבחן שהתחיל, ורק הוא והמורה רואים', async () => {
    await assertSucceeds(setDoc(file('dana', 'e_dana_00'), chunk('dana')))
    await assertSucceeds(mine('dana', 'dana'))
    await assertSucceeds(mine('teacher', 'dana'))
    await assertFails(mine('omer', 'dana'))
    await assertFails(getDoc(file('noa', 'e_dana_00')))
    await assertSucceeds(updateDoc(file('dana', 'e_dana_00'), { order: 3 }))
    await assertFails(updateDoc(file('dana', 'e_dana_00'), { type: 'image/jpeg' }))
    await assertSucceeds(deleteDoc(file('dana', 'e_dana_00')))
  })
  it('רק במקומות הקבועים, בשם עצמו ובגודל מותר', async () => {
    await assertFails(setDoc(file('dana', 'e_dana_30'), chunk('dana', { slot: '30' })))
    await assertFails(setDoc(file('dana', 'other'), chunk('dana')))
    await assertFails(setDoc(file('omer', 'e_dana_00'), chunk('dana')))
    await assertFails(setDoc(file('dana', 'e_dana_00'), chunk('dana', { type: 'text/html' })))
    await assertFails(setDoc(file('dana', 'e_dana_00'), chunk('dana', { data: Bytes.fromUint8Array(new Uint8Array(900_001)) })))
    // מי שלא התחיל את המבחן
    await assertFails(setDoc(file('omer', 'e_omer_00'), chunk('omer')))
  })
  it('אחרי ההגשה או סוף הזמן אי אפשר להעלות או להסיר', async () => {
    await assertSucceeds(setDoc(file('dana', 'e_dana_00'), chunk('dana')))
    await seed(`${E}/sheets/dana`, { startedAt: new Date(), answers: {}, submittedAt: new Date() })
    await assertFails(setDoc(file('dana', 'e_dana_01'), chunk('dana', { slot: '01' })))
    await assertFails(deleteDoc(file('dana', 'e_dana_00')))
    await seed(`${E}/sheets/dana`, { startedAt: new Date(Date.now() - 3_600_000), answers: {} })
    await assertFails(setDoc(file('dana', 'e_dana_01'), chunk('dana', { slot: '01' })))
    await assertSucceeds(deleteDoc(file('teacher', 'e_dana_00')))
  })
  it('במטלה: עד המועד', async () => {
    const task = chunk('omer', { work: 't', kind: 'task' })
    await assertSucceeds(setDoc(file('omer', 't_omer_00'), task))
    await seed(T, { title: 'מטלה', items: [{}], due: new Date(Date.now() - 3_600_000), createdAt: new Date() })
    await assertFails(setDoc(file('omer', 't_omer_01'), { ...task, slot: '01' }))
    await assertFails(deleteDoc(file('omer', 't_omer_00')))
    // אחרי שיוצאים מהכיתה אפשר למחוק
    await updateDoc(doc(as('omer'), 'users/omer'), { classId: null, joinCode: null })
    await assertSucceeds(deleteDoc(file('omer', 't_omer_00')))
  })
  it('הסבר בדף המבחן: נשמר עד ההגשה', async () => {
    const sheet = doc(as('dana'), `${E}/sheets/dana`)
    await assertSucceeds(updateDoc(sheet, new FieldPath('notes', '0'), 'ΣF = m·a'))
    await assertFails(updateDoc(sheet, { notes: 'טקסט' }))
    await assertFails(updateDoc(doc(as('teacher'), `${E}/sheets/dana`), new FieldPath('notes', '0'), 'אחר'))
    await assertSucceeds(updateDoc(sheet, { answers: {}, submittedAt: serverTimestamp() }))
    await assertFails(updateDoc(sheet, new FieldPath('notes', '0'), 'אחרי'))
  })
})

describe('מחיקת כיתה', () => {
  const emptied = { classId: null, joinCode: null }

  it('רק מורה הכיתה מוציא ממנה תלמיד ומוחק אותה', async () => {
    await assertFails(updateDoc(doc(as(OWNER_UID), 'users/dana'), emptied))
    await assertFails(updateDoc(doc(as('omer'), 'users/dana'), emptied))
    await assertFails(deleteDoc(doc(as(OWNER_UID), 'classes/a')))
    await assertFails(updateDoc(doc(as('teacher'), 'users/noa'), emptied))
    await assertFails(updateDoc(doc(as('teacher'), 'users/dana'), { ...emptied, name: 'אחר' }))
    await assertSucceeds(updateDoc(doc(as('teacher'), 'users/dana'), emptied))
    await assertSucceeds(deleteDoc(doc(as('teacher'), 'classes/a')))
  })

  it('מורה הכיתה מוחק תשובות ושיחה פרטית של תלמיד, ומנהל האתר לא', async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore()
      await setDoc(doc(db, 'classes/a/taskResults/dana'), { tasks: {}, last: 't' })
      await setDoc(doc(db, 'classes/a/private/dana'), { name: 'dana', fromAdmin: false, at: new Date(0) })
    })
    for (const path of ['classes/a/taskResults/dana', 'classes/a/private/dana']) {
      await assertFails(deleteDoc(doc(as(OWNER_UID), path)))
      await assertSucceeds(deleteDoc(doc(as('teacher'), path)))
    }
  })
})

describe('משתמשי הדוגמה', () => {
  const persona = (uid: string, classId: string | null) => ({ ...profile(uid, classId), email: 'demo@example.com', createdAt: new Date(0), lastActive: serverTimestamp() })
  beforeEach(async () => {
    const db = as(OWNER_UID)
    await setDoc(doc(db, 'classes/demo'), { name: 'כיתה לדוגמה', teacher: 'x', createdAt: serverTimestamp() })
    await setDoc(doc(db, 'users/demo-student'), persona('demo-student', 'demo'))
  })
  it('מנהל האתר משחק בשמם: התקדמות, תשובות, ימים, צ׳אט ומצב הכיתה', async () => {
    const db = as(OWNER_UID)
    await assertSucceeds(updateDoc(doc(db, 'users/demo-student'), { progress: {}, lastActive: serverTimestamp() }))
    await assertSucceeds(addDoc(collection(db, 'users/demo-student/answers'), answer()))
    // תשובה שהועתקה מהחשבון האמיתי, עם המועד שלה. בחשבון אמיתי אי אפשר
    await assertSucceeds(addDoc(collection(db, 'users/demo-student/answers'), { ...answer(), at: new Date(0) }))
    await assertFails(addDoc(collection(db, `users/${OWNER_UID}/answers`), { ...answer(), at: new Date(0) }))
    await assertSucceeds(setDoc(doc(db, 'users/demo-student/days/2027-01-01'), { hours: {} }))
    await assertSucceeds(setDoc(doc(db, 'classes/demo/players/demo-student'), { name: 'demo-student', points: 0, stats: {} }))
    await assertSucceeds(addDoc(collection(db, 'classes/demo/chat'), { uid: 'demo-student', name: 'demo-student', fromAdmin: false, kind: 'text', text: 'שלום', at: serverTimestamp() }))
    await assertSucceeds(setDoc(doc(db, 'classes/demo/sim/state'), { through: '2027-01-01' }))
    await assertSucceeds(getDocs(query(collection(db, 'users'), where('classId', 'in', ['demo']))))
  })
  it('אף אחד אחר לא רואה את הכיתה לדוגמה ולא כותב בה', async () => {
    for (const uid of ['dana', 'teacher']) {
      for (const path of ['users/demo-student', 'classes/demo', 'classes/demo/sim/state']) await assertFails(getDoc(doc(as(uid), path)))
      await assertFails(setDoc(doc(as(uid), 'users/demo-other'), persona('demo-other', 'demo')))
      await assertFails(updateDoc(doc(as(uid), 'users/demo-student'), { progress: {} }))
    }
  })
  it('משתמש דוגמה לא נמצא בכיתה אמיתית', async () => {
    await assertFails(setDoc(doc(as(OWNER_UID), 'users/demo-x'), persona('demo-x', 'a')))
    await assertFails(updateDoc(doc(as(OWNER_UID), 'users/demo-student'), { classId: 'a', joinCode: 'CODEAAAA' }))
  })
})
