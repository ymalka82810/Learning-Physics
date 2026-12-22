import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'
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

// dana ו־omer בכיתה א׳, noa בכיתה ב׳, new עוד לא הצטרף. teacher מנהל את כיתה א׳, head מנהל ראשי.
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
      setDoc(doc(db, 'roles/head'), { role: 'head' }),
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
  it('מנהל כיתה רואה רק את הכיתה שלו, ומנהל ראשי רואה הכול', async () => {
    const users = (uid: string) => collection(as(uid), 'users')
    await assertSucceeds(getDocs(query(users('teacher'), where('classId', '==', 'a'))))
    await assertFails(getDocs(query(users('teacher'), where('classId', '==', 'b'))))
    await assertFails(getDocs(users('teacher')))
    await assertFails(getDoc(doc(as('teacher'), 'users/noa')))
    await assertSucceeds(getDocs(users('head')))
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
  it('רק עם קוד נכון', async () => {
    const me = doc(as('new'), 'users/new')
    await assertFails(updateDoc(me, { classId: 'a' }))
    await assertFails(updateDoc(me, { classId: 'a', joinCode: 'WRONGONE' }))
    await assertFails(updateDoc(me, { classId: 'a', joinCode: 'CODEBBBB' }))
    await assertSucceeds(updateDoc(me, { classId: 'a', joinCode: 'CODEAAAA' }))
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
  })
})

describe('כרטיס בכיתה', () => {
  const card = (name: string) => ({ name, points: 120, stats: {} })
  const at = (uid: string, path: string) => doc(as(uid), path)
  beforeEach(() =>
    env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), 'classes/a/players/dana'), card('dana'))),
  )
  it('רק הכיתה והמנהלים שלה רואים', async () => {
    for (const uid of ['omer', 'teacher', 'head', OWNER_UID])
      await assertSucceeds(getDocs(collection(as(uid), 'classes/a/players')))
    for (const uid of ['noa', 'new']) await assertFails(getDocs(collection(as(uid), 'classes/a/players')))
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

describe('תפקידים וכיתות', () => {
  it('אף אחד לא יכול למנות את עצמו', async () => {
    await assertFails(setDoc(doc(as('dana'), 'roles/dana'), { role: 'head' }))
    await assertFails(setDoc(doc(as('teacher'), 'roles/teacher'), { role: 'head' }))
    await assertFails(setDoc(doc(as('teacher'), 'roles/dana'), { role: 'class', classId: 'a' }))
  })
  it('מנהל ראשי ממנה אחרים ופותח כיתה עם קוד', async () => {
    const db = as('head')
    await assertSucceeds(setDoc(doc(db, 'roles/dana'), { role: 'head' }))
    await assertSucceeds(deleteDoc(doc(db, 'roles/dana')))
    const batch = writeBatch(db)
    batch.set(doc(db, 'classes/c'), { name: 'כיתה ג', createdAt: serverTimestamp() })
    batch.set(doc(db, 'classCodes/CODECCCC'), { classId: 'c', className: 'כיתה ג' })
    await assertSucceeds(batch.commit())
    await assertSucceeds(getDocs(collection(db, 'classCodes')))
  })
  it('אחרים לא פותחים כיתה', async () => {
    for (const uid of ['dana', 'teacher'])
      await assertFails(setDoc(doc(as(uid), 'classes/c'), { name: 'כיתה ג', createdAt: serverTimestamp() }))
  })
})

describe('המנהל הראשי של האתר', () => {
  it('מנהל גם בלי מסמך תפקיד: רואה תלמידים, פותח כיתה ורואה פניות', async () => {
    const db = as(OWNER_UID)
    await assertSucceeds(setDoc(doc(db, `users/${OWNER_UID}`), profile(OWNER_UID)))
    await assertSucceeds(getDocs(collection(db, 'users')))
    await assertSucceeds(getDocs(collection(db, 'inquiries')))
    const batch = writeBatch(db)
    batch.set(doc(db, 'classes/c'), { name: 'כיתה ג', createdAt: serverTimestamp() })
    batch.set(doc(db, 'classCodes/CODECCCC'), { classId: 'c', className: 'כיתה ג' })
    await assertSucceeds(batch.commit())
  })
})

describe('תשובות', () => {
  it('תלמיד שומר רק אצל עצמו, ולא משנה בדיעבד', async () => {
    await assertSucceeds(addDoc(collection(as('dana'), 'users/dana/answers'), answer()))
    await assertFails(addDoc(collection(as('omer'), 'users/dana/answers'), answer()))
    await assertFails(updateDoc(doc(as('dana'), 'users/dana/answers/1'), { correct: false }))
  })
})

describe('פניות', () => {
  it('שולחים רק בשם עצמך ולכיתה שלך', async () => {
    await assertSucceeds(addDoc(collection(as('dana'), 'inquiries'), inquiry('dana', 'a')))
    await assertFails(addDoc(collection(as('dana'), 'inquiries'), inquiry('omer', 'a')))
    await assertFails(addDoc(collection(as('dana'), 'inquiries'), inquiry('dana', 'b')))
    await assertFails(addDoc(collection(as('dana'), 'inquiries'), { ...inquiry('dana', 'a'), text: '' }))
  })
  it('רק השולח ומנהל מתאים קוראים', async () => {
    await assertSucceeds(getDocs(query(collection(as('dana'), 'inquiries'), where('uid', '==', 'dana'))))
    await assertFails(getDoc(doc(as('omer'), 'inquiries/dana1')))
    await assertSucceeds(getDocs(query(collection(as('teacher'), 'inquiries'), where('classId', '==', 'a'))))
    await assertFails(getDocs(collection(as('teacher'), 'inquiries')))
    await assertSucceeds(getDocs(collection(as('head'), 'inquiries')))
  })
  it('תלמיד לא מסמן פנייה כנענתה ולא מתחזה למנהל', async () => {
    const reply = { uid: 'dana', name: 'dana', text: 'שלום', at: serverTimestamp() }
    const replies = (uid: string) => collection(as(uid), 'inquiries/dana1/replies')
    await assertFails(updateDoc(doc(as('dana'), 'inquiries/dana1'), { status: 'answered' }))
    await assertSucceeds(updateDoc(doc(as('dana'), 'inquiries/dana1'), { ownerSeen: true, status: 'new' }))
    await assertFails(addDoc(replies('dana'), { ...reply, fromAdmin: true }))
    await assertSucceeds(addDoc(replies('dana'), { ...reply, fromAdmin: false }))
    await assertFails(addDoc(replies('omer'), { ...reply, uid: 'omer', fromAdmin: false }))
    await assertSucceeds(addDoc(replies('teacher'), { ...reply, uid: 'teacher', fromAdmin: true }))
    await assertSucceeds(updateDoc(doc(as('teacher'), 'inquiries/dana1'), { status: 'answered', ownerSeen: false }))
    await assertFails(updateDoc(doc(as('teacher'), 'inquiries/dana1'), { text: 'שיניתי' }))
  })
})
