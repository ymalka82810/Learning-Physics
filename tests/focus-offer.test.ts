import { beforeEach, expect, it, vi } from 'vitest'
import { countOffer, knowsFocus, shouldOfferFocus } from '../src/focus/offer'
import { memoryStorage } from '../src/shared/storage'

beforeEach(() => void vi.stubGlobal('localStorage', memoryStorage()))

it('המיקוד מוצע פעמיים, ולא יותר', () => {
  const seen = [1, 2, 3, 4].map(() => {
    const offered = shouldOfferFocus()
    if (offered) countOffer()
    return offered
  })
  expect(seen).toEqual([true, true, false, false])
})
it('מי שכבר נכנס למיקוד לא נשאל שוב', () => {
  countOffer()
  knowsFocus()
  expect(shouldOfferFocus()).toBe(false)
})
it('ערך פגום נחשב כאילו עוד לא הוצע', () => {
  localStorage.setItem('focus-offers', 'x')
  expect(shouldOfferFocus()).toBe(true)
})
