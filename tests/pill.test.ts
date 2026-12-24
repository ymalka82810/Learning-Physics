import { describe, expect, it } from 'vitest'
import { ease, fillAt, pillAt, tabAt } from '../src/shared/pill'

const tabs = [300, 200, 100, 0].map((left) => ({ left, right: left + 100 }))

describe('הסימון בסרגל התחתון', () => {
  it('בוחר את הכפתור הקרוב לאצבע, גם מחוץ לסרגל', () => {
    expect(tabAt(tabs, 350)).toBe(0)
    expect(tabAt(tabs, 160)).toBe(2)
    expect(tabAt(tabs, -40)).toBe(3)
  })
  it('עומד באמצע הכפתור, ונוטה לכיוון האצבע', () => {
    expect(pillAt(tabs[1]!)).toEqual({ left: 208, right: 292 })
    expect(pillAt(tabs[1]!, 270).left).toBeCloseTo(214)
  })
  it('בלשוניות ממלא את כל הכפתור', () => {
    expect(fillAt(tabs[1]!)).toEqual({ left: 200, right: 300 })
  })
  it('נמתח בדרך ומגיע בדיוק ליעד', () => {
    const goal = pillAt(tabs[3]!)
    let at = pillAt(tabs[0]!)
    at = ease(at, goal, 50)
    expect(at.right - at.left).toBeGreaterThan(100)
    for (let i = 0; i < 80; i++) at = ease(at, goal, 16)
    expect(at).toEqual(goal)
  })
})
