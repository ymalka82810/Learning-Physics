import { fallDistance, fallSpeed, fallTime, heightAfter, landingSpeed, throwHeight, throwRange } from '../src/physics/flight'
import { toMetersPerSecond } from '../src/physics/kinematics'
import { describe, expect, it } from 'vitest'
import {
  acceleration,
  connected,
  frictionForce,
  normalInElevator,
  pullForStart,
  slopeAcceleration,
  weight,
} from '../src/physics/dynamics'
import {
  areaUnder,
  averageSpeed,
  brakingDistance,
  displacementAtRightAngle,
  distanceWithAcceleration,
  meeting,
  speedAfterDistance,
} from '../src/physics/kinematics'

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

describe('תנועה: הדוגמאות ממסמך הנושאים', () => {
  it('העתק בזווית ישרה: 30 ו־40 מטר', () => expect(displacementAtRightAngle(30, 40)).toBe(50))
  it('60 ק״מ ב־60 קמ״ש ועוד 60 ק״מ ב־30 קמ״ש: 40 קמ״ש', () => {
    expect(averageSpeed([{ distance: 60, time: 1 }, { distance: 60, time: 2 }])).toBe(40)
  })
  it('האצה ממנוחה ל־10 ב־4 שניות ועוד 6 שניות: 80 מטר', () => {
    expect(areaUnder([[0, 0], [4, 10], [10, 10]])).toBe(80)
  })
  it('בלימה מ־20 מטר לשנייה ב־5 מטר לשנייה בריבוע: 40 מטר', () => {
    expect(brakingDistance(20, 5)).toBe(40)
    // אותה תשובה דרך הזמן: 4 שניות עד עצירה
    expect(distanceWithAcceleration({ speed: 20, acceleration: -5, time: 4 })).toBe(40)
  })
  it('מ־10 מטר לשנייה, תאוצה 5 לאורך 30 מטר: 20 מטר לשנייה', () => {
    expect(speedAfterDistance({ speed: 10, acceleration: 5, distance: 30 })).toBe(20)
  })
})

describe('כוחות: הדוגמאות ממסמך הנושאים', () => {
  it('10 ק״ג במעלית שמאיצה מעלה ב־2: 120 ניוטון', () => {
    expect(weight(10)).toBe(100)
    expect(normalInElevator(10, 2)).toBe(120)
  })
  it('20 ניוטון על קרון של 3 ק״ג ואחריו 2 ק״ג: מתיחות 8', () => {
    expect(connected({ pull: 20, front: 3, back: 2 })).toEqual({ acceleration: 4, tension: 8 })
  })
  it('5 ק״ג, מקדם 0.2, כוח 30: תאוצה 4', () => {
    expect(acceleration(30 - frictionForce(0.2, 5), 5)).toBe(4)
  })
  it('מדרון חלק של 30 מעלות: 5. מדרון של 37 מעלות עם מקדם 0.25: 4', () => {
    expect(slopeAcceleration({ sin: 0.5, cos: 0.87 })).toBe(5)
    expect(slopeAcceleration({ sin: 0.6, cos: 0.8, coefficient: 0.25 })).toBeCloseTo(4)
  })
})

describe('יחידות, נפילה וזריקה', () => {
  it('72 קמ״ש הם 20 מטר לשנייה', () => expect(toMetersPerSecond(72)).toBe(20))
  it('נפילה של 3 שניות: 45 מטר ו־30 מטר לשנייה', () => {
    expect(fallDistance(3)).toBe(45)
    expect(fallTime(45)).toBe(3)
    expect(fallSpeed(45)).toBe(30)
  })
  it('זריקה למעלה ב־20: שיא 20 מטר, ואחרי 3 שניות בגובה 15', () => {
    expect(throwHeight(20)).toBe(20)
    expect(heightAfter(20, 3)).toBe(15)
    expect(heightAfter(20, 4)).toBe(0)
  })
  it('זריקה אופקית מ־20 מטר ב־15: נוחתת אחרי 30 מטר ב־25 מטר לשנייה', () => {
    expect(throwRange(15, 20)).toBe(30)
    expect(landingSpeed(15, 20)).toBe(25)
  })
})
