import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { OWNER_UID } from '../src/shared/owner'

it('המנהל הראשי באתר ובכללי האבטחה הוא אותו משתמש', () => {
  expect(readFileSync('firestore.rules', 'utf8')).toContain(`request.auth.uid == '${OWNER_UID}'`)
})
