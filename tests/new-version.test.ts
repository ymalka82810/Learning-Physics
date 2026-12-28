import { describe, expect, it } from 'vitest'
import { bundleOf } from '../src/shared/NewVersion'

describe('זיהוי גרסה חדשה', () => {
  it('לפי שם קובץ הקוד שבדף', () => {
    expect(bundleOf('<script type="module" crossorigin src="./assets/index-BcO5u-_s.js"></script>')).toBe('assets/index-BcO5u-_s.js')
    expect(bundleOf('<script type="module" src="/src/main.tsx"></script>')).toBeNull()
  })
})
