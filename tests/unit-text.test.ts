import { describe, expect, it } from 'vitest'
import { readAnswer, unitText } from '../src/questions/unitText'

describe('יחידות ליד שדה התשובה', () => {
  it('שם וסימון', () => {
    expect(unitText('מטר לשנייה')).toBe('מטר לשנייה (m/s)')
    expect(unitText('מטר לשנייה בריבוע')).toBe('מטר לשנייה בריבוע (m/s²)')
    expect(unitText('ניוטון')).toBe('ניוטון (N)')
  })
  it('מה שלא מוכר נשאר', () => {
    expect(unitText('כוחות')).toBe('כוחות')
    expect(unitText('מטר (m), או קילומטר (km)')).toBe('מטר (m), או קילומטר (km)')
  })
  it.each([
    ['5', 'מטר לשנייה', 5],
    ['5 m/s', 'מטר לשנייה', 5],
    ['−2.5m/s', 'm/s', -2.5],
    ['1,200 מטר', 'מטרים', 1200],
    ['9,8 m/s2', 'מטר לשנייה בריבוע', 9.8],
    ['9.8 m/s^2', 'm/s²', 9.8],
    ['3 kg', 'ק״ג', 3],
    ['3 ק"ג', 'קילוגרם', 3],
    ['30°', 'מעלות', 30],
    ['4 N', 'ניוטון (N)', 4],
    ['6 כוחות', 'כוחות', 6],
  ])('תשובה עם היחידה של השדה: "%s"', (raw, unit, value) => expect(readAnswer(raw, unit)).toBe(value))
  it.each([
    ['18 km/h', 'מטר לשנייה'],
    ['5 m', 'מטר לשנייה'],
    ['5 m/s', 'm/s²'],
    ['5 m', 'מטר (m), או קילומטר (km)'],
    ['m/s', 'm/s'],
    ['3*4', 'm'],
    ['1.2.3 m', 'm'],
    ['5 m', ''],
    ['', 'm'],
  ])('יחידה אחרת, או לא מספר: "%s"', (raw, unit) => expect(readAnswer(raw, unit)).toBeNull())
})
