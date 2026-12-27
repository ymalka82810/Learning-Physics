import { expect, it } from 'vitest'
import { authDomainFor } from '../src/shared/firebase'

it('באתר שב־Firebase הכניסה עוברת דרך האתר עצמו, ובשאר הכתובות דרך הכתובת הרגילה', () => {
  expect(authDomainFor('f-equals-ma.web.app')).toBe('f-equals-ma.web.app')
  for (const host of ['ymalka82810.github.io', 'localhost', '']) expect(authDomainFor(host)).toBe('learning-physics-553f7.firebaseapp.com')
})
