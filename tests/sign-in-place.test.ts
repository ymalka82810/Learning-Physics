import { expect, test } from 'vitest'
import { isInApp, isOldAddress, newAddress, openOutside } from '../src/account/signInPlace'

const chromeAndroid = 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36'
const webview = 'Mozilla/5.0 (Linux; Android 14; SM-S918B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0 Mobile Safari/537.36'
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)'
const safari = `${iphone} Version/18.0 Mobile/15E148 Safari/604.1`
const chromeIos = `${iphone} CriOS/130.0 Mobile/15E148 Safari/604.1`
const desktop = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'

test('דפדפן רגיל לא נחסם', () => {
  for (const agent of [chromeAndroid, safari, chromeIos, desktop]) expect(isInApp(agent, false)).toBe(false)
  // האתר שהותקן במסך הבית של אייפון
  expect(isInApp(`${iphone} Mobile/15E148`, true)).toBe(false)
})

test('דפדפן בתוך אפליקציה מזוהה', () => {
  expect(isInApp(webview, false)).toBe(true)
  expect(isInApp(`${iphone} Mobile/15E148`, false)).toBe(true)
  expect(isInApp(`${safari} Instagram 350.0`, false)).toBe(true)
  expect(isInApp(`${iphone} Mobile/15E148 [FBAN/FBIOS;FBAV/480.0]`, false)).toBe(true)
})

test('מהכתובת הישנה עוברים לחדשה עם קישור ההזמנה', () => {
  expect(isOldAddress('ymalka82810.github.io')).toBe(true)
  expect(isOldAddress('f-equals-ma.web.app')).toBe(false)
  expect(isOldAddress('localhost')).toBe(false)
  expect(newAddress('#/join/ABC')).toBe('https://f-equals-ma.web.app/#/join/ABC')
})

test('פתיחה מחוץ לאפליקציה, רק באנדרואיד', () => {
  expect(openOutside(webview, 'https://f-equals-ma.web.app/#/join/ABC')).toBe(
    'intent://f-equals-ma.web.app/#/join/ABC#Intent;scheme=https;action=android.intent.action.VIEW;end',
  )
  expect(openOutside(safari, 'https://f-equals-ma.web.app/')).toBeNull()
})
