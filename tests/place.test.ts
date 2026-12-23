import { describe, expect, it } from 'vitest'
import { placeMenu } from '../src/play/place'

const screen = { top: 0, bottom: 740, width: 400 }
const field = (top: number, left = 16) => ({ top, bottom: top + 46, left, right: left + 120 })

describe('איפה נפתחת רשימת הבחירה', () => {
  it('למטה כשיש מקום, ולמעלה ליד תחתית המסך', () => {
    expect(placeMenu(field(100), 200, screen)).toEqual({ up: false, side: 'left', height: 200 })
    expect(placeMenu(field(640), 200, screen)).toEqual({ up: true, side: 'left', height: 200 })
  })
  it('רשימה ארוכה מתקצרת למקום שיש, ונגללת', () => {
    const place = placeMenu(field(430), 900, screen)
    expect(place.up).toBe(true)
    expect(place.height).toBe(340)
    expect(placeMenu(field(300), 900, { ...screen, bottom: 560 })).toMatchObject({ up: true, height: 286 })
  })
  it('כפתור בצד ימין פותח רשימה שצמודה לימין', () => {
    expect(placeMenu(field(100, 264), 200, screen).side).toBe('right')
  })
})
