import { expect, it } from 'vitest'
import { ensureStorage, memoryStorage } from '../src/shared/storage'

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
