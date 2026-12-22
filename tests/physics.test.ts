import { describe, expect, it } from 'vitest'
import { acceleration, pullForStart } from '../src/physics/dynamics'
import { meeting } from '../src/physics/kinematics'

describe('מפגש בין שני גופים', () => {
  it('הדוגמה ממסמך הנושאים: 10 שניות, 200 מטר מהמהירה', () => {
    expect(meeting({ distance: 300, speedA: 20, speedB: 10 })).toEqual({ time: 10, positionFromA: 200 })
  })
  it('יציאה מאוחרת: 20 מטר לשנייה לבד במשך 3 שניות, ואז 8 שניות יחד', () => {
    // 60 מטר לבד, נשארו 240, ו־240 חלקי 30 הם 8
    expect(meeting({ distance: 300, speedA: 20, speedB: 10, delayB: 3 })).toEqual({ time: 11, positionFromA: 220 })
  })
  it('אם הראשון מגיע לפני שהשני יצא, המפגש הוא בנקודת היציאה של השני', () => {
    expect(meeting({ distance: 40, speedA: 20, speedB: 10, delayB: 5 })).toEqual({ time: 2, positionFromA: 40 })
  })
})

describe('החוק השני', () => {
  it('הדוגמה ממסמך הנושאים: 20 ניוטון על 4 ק״ג', () => {
    expect(acceleration(20, 4)).toBe(5)
  })
  it('כוח מושך: 40 ק״ג, 6 מטר לשנייה ב־3 שניות, התנגדות 20 ניוטון', () => {
    expect(pullForStart({ mass: 40, speed: 6, time: 3, resistance: 20 })).toBe(100)
  })
})
