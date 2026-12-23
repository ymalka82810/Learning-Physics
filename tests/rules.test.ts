import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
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
  it('מנהל ראשי מופיע בלוח בלי להצטרף, ורק בכיתה שקיימת', async () => {
    await env.withSecurityRulesDisabled(async (c) => {
      await setDoc(doc(c.firestore(), 'classes/a'), { name: 'א' })
      await setDoc(doc(c.firestore(), `users/${OWNER_UID}`), { name: 'owner', classId: null })
      await setDoc(doc(c.firestore(), 'users/teacher'), { name: 'teacher', classId: null })
    })
    await assertSucceeds(setDoc(at(OWNER_UID, `classes/a/players/${OWNER_UID}`), card('owner')))
    await assertFails(setDoc(at(OWNER_UID, `classes/missing/players/${OWNER_UID}`), card('owner')))
    await assertFails(setDoc(at('teacher', 'classes/a/players/teacher'), card('teacher')))
  })
  it('בכרטיס מותרת רק התמונה של החשבון עצמו', async () => {
    const photo = 'https://example.com/dana.png'
    await env.withSecurityRulesDisabled((c) => updateDoc(doc(c.firestore(), 'users/dana'), { photo }))
    await assertSucceeds(setDoc(at('dana', 'classes/a/players/dana'), { ...card('dana'), photo }))
    await assertFails(setDoc(at('dana', 'classes/a/players/dana'), { ...card('dana'), photo: 'https://example.com/other.png' }))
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
    await assertFails(setDoc(doc(as('teacher'), 'roles/dana'), { role: 'class', classIds: ['a'] }))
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

describe('יציאה מכיתה', () => {
  const me = () => doc(as('dana'), 'users/dana')
  it('לא עוברים ישירות מכיתה לכיתה, רק אחרי יציאה', async () => {
    await assertFails(updateDoc(me(), { classId: 'b', joinCode: 'CODEBBBB' }))
    await assertFails(updateDoc(me(), { classId: null }))
    await assertSucceeds(updateDoc(me(), { classId: null, joinCode: null }))
    await assertSucceeds(updateDoc(me(), { classId: 'b', joinCode: 'CODEBBBB' }))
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

  it('מנהל לא שולח פנייה למנהלים', async () => {
    await assertFails(addDoc(inquiries('teacher'), inquiry('teacher', 'a')))
    await assertFails(addDoc(inquiries('head'), inquiry('head', null)))
  })
  it('מנהל כותב בפרטי רק לתלמידים שלו, ולא למנהל', async () => {
    await assertSucceeds(addDoc(inquiries('teacher'), personal('teacher', 'dana', 'a')))
    await assertSucceeds(addDoc(inquiries('head'), personal('head', 'noa', 'b')))
    await assertSucceeds(addDoc(inquiries('head'), personal('head', 'new', null)))
    await assertFails(addDoc(inquiries('teacher'), personal('teacher', 'noa', 'b')))
    await assertFails(addDoc(inquiries('head'), personal('head', 'teacher', 'a')))
    await assertFails(addDoc(inquiries('head'), personal('teacher', 'dana', 'a')))
    await assertFails(addDoc(inquiries('omer'), personal('omer', 'dana', 'a')))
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
    await assertSucceeds(getDocs(collection(as('head'), 'news')))
    await assertFails(deleteDoc(doc(as('dana'), 'news/1')))
    await assertSucceeds(deleteDoc(doc(as('teacher'), 'news/1')))
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { newsSeen: serverTimestamp() }))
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
  })
  it('כל אחד שומר את החזרה היומית שלו בלבד', async () => {
    const daily = { day: '2026-12-23', questions: [], results: [2] }
    await assertSucceeds(updateDoc(doc(as('dana'), 'users/dana'), { daily }))
    await assertFails(updateDoc(doc(as('omer'), 'users/dana'), { daily }))
    await assertFails(updateDoc(doc(as('dana'), 'users/dana'), { daily: { ...daily, more: 1 } }))
  })
})

describe('מנהל של כמה כיתות', () => {
  const of = (uid: string, name: string, classIds: string[]) => getDocs(query(collection(as(uid), name), where('classId', 'in', classIds)))
  beforeEach(() => assertSucceeds(setDoc(doc(as('head'), 'roles/new'), { role: 'class', classIds: ['a', 'b'] })))
  it('רואה את כל הכיתות שלו, ורק אותן', async () => {
    for (const name of ['users', 'inquiries', 'news']) await assertSucceeds(of('new', name, ['a', 'b']))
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
    await assertSucceeds(setDoc(doc(as('head'), 'roles/noa'), { role: 'class', classIds: ['a'] }))
    await assertSucceeds(of('noa', 'news', ['a', 'b']))
    await assertFails(getDoc(doc(as('noa'), 'classes/c')))
  })
  it('אחרי ביטול המינוי הגישה נסגרת', async () => {
    await assertSucceeds(deleteDoc(doc(as('head'), 'roles/new')))
    await assertFails(of('new', 'users', ['a']))
  })
  it('מינוי חייב להיות תקין', async () => {
    await assertFails(setDoc(doc(as('head'), 'roles/dana'), { role: 'class', classIds: [] }))
    await assertFails(setDoc(doc(as('head'), 'roles/dana'), { role: 'class', classIds: 'a' }))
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
