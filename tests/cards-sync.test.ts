import { beforeEach, describe, expect, it, vi } from 'vitest'

const saved: { id: string; data: () => object }[] = []
const written: Record<string, object> = {}
const updated: Record<string, object> = {}

vi.mock('firebase/firestore', () => ({
  collection: () => null,
  doc: (_: unknown, ...path: string[]) => path.join('/'),
  getDocs: async () => ({ docs: saved }),
  setDoc: async (path: string, data: object) => void (written[path] = data),
  updateDoc: async (path: string, data: object) => void (updated[path] = data),
  serverTimestamp: () => 'now',
}))
vi.mock('../src/shared/firebase', () => ({ db: null, auth: null }))
vi.mock('../src/admin/data', () => ({
  loadClassStudents: async () => [
    { uid: 'new', name: 'חדשה', classId: 'a', progress: {} },
    { uid: 'old', name: 'ותיק', classId: 'a', progress: {} },
  ],
}))

const { refreshSummary } = await import('../src/site/summary')

describe('כשהאתר של המורה נפתח או שהוא מאשר תלמידים', () => {
  beforeEach(() => {
    saved.length = 0
    for (const key of Object.keys(written)) delete written[key]
    for (const key of Object.keys(updated)) delete updated[key]
  })

  it('מי שאין לו כרטיס מקבל כרטיס עם אפס, וכרטיס מעודכן לא משתנה', async () => {
    saved.push({ id: 'old', data: () => ({ points: 0, apples: 0 }) })
    refreshSummary('a')
    await vi.waitFor(() => expect(written['classes/a/players/new']).toEqual({ name: 'חדשה', points: 0, apples: 0, stats: {} }))
    expect(written['classes/a/players/old']).toBeUndefined()
    expect(updated).toEqual({})
    expect(written['classes/a/summary/stats']).toBeDefined()
  })

  it('בכרטיס שהתיישן משתנים רק נקודות ותפוחים', async () => {
    saved.push({ id: 'old', data: () => ({ points: 500, apples: 0 }) })
    refreshSummary('a')
    await vi.waitFor(() => expect(updated['classes/a/players/old']).toEqual({ points: 0, apples: 0 }))
  })
})
