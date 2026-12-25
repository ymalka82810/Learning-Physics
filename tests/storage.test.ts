import { expect, it, vi } from 'vitest'
import { ensureStorage, memoryStorage } from '../src/shared/storage'

vi.mock('../src/shared/firebase', () => ({ auth: { currentUser: null } }))

const throws = () => {
  throw new Error('blocked')
}

it('אחסון שעובד נשאר כמו שהוא', () => {
  const real = memoryStorage()
  const host = { localStorage: real }
  ensureStorage(host, 'localStorage')
  expect(host.localStorage).toBe(real)
  expect(real.length).toBe(0)
})
it('אחסון חסום או חסר מוחלף, והאתר ממשיך לעבוד', () => {
  const blocked = Object.defineProperty({}, 'localStorage', { configurable: true, get: throws }) as { localStorage: Storage }
  for (const host of [blocked, { localStorage: null as unknown as Storage }]) {
    ensureStorage(host, 'localStorage')
    host.localStorage.setItem('a', '1')
    expect(host.localStorage.getItem('a')).toBe('1')
    expect(host.localStorage.getItem('b')).toBeNull()
  }
})
it('אחסון מלא: מה שכבר נשמר עוד נקרא', () => {
  const full = memoryStorage()
  full.setItem('theme', 'dark')
  const host = { localStorage: { ...full, length: 1, setItem: throws } as Storage }
  ensureStorage(host, 'localStorage')
  expect(host.localStorage.getItem('theme')).toBe('dark')
  host.localStorage.setItem('theme', 'light')
  expect(host.localStorage.getItem('theme')).toBe('light')
})

it('מה שנשמר פגום לא נטען, ומה שתקין כן', async () => {
  const [local, session] = [memoryStorage(), memoryStorage()]
  vi.stubGlobal('localStorage', local)
  vi.stubGlobal('sessionStorage', session)
  const { loadExam, storeExam } = await import('../src/practice/exam')
  const { loadRound, saveRound } = await import('../src/practice/round')
  const { emptyDraft, loadDraft, saveDraft } = await import('../src/tasks/draft')
  for (const bad of ['5', 'null', '{}', '[]', '"x"', 'garbage{', '{"items":5}']) {
    local.setItem('exam/u', bad)
    local.setItem('task-draft-', bad)
    session.setItem('r', bad)
    expect(loadExam('u'), bad).toBeNull()
    expect(loadDraft(false).items, bad).toEqual([])
    expect(loadRound('r'), bad).toEqual({ outcomes: [], open: null })
  }
  const exam = { id: 'e', startedAt: 1, minutes: 10, questions: [], answers: [] }
  storeExam('u', exam)
  expect(loadExam('u')).toEqual(exam)
  saveDraft(false, { ...emptyDraft(false), title: 'א' })
  expect(loadDraft(false).title).toBe('א')
  const round = { outcomes: [{ won: true, points: 1 }], open: null }
  saveRound('r', round)
  expect(loadRound('r')).toEqual(round)
})
