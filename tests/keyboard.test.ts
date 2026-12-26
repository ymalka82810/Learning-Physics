import { describe, expect, it } from 'vitest'
import { keyboardCovers } from '../src/chat/useKeyboardFit'

describe("הצ'אט והמקלדת של הטלפון", () => {
  it('הפרש בגובה של שורת הכתובת אינו מקלדת, ולכן לא נשאר רווח', () => {
    expect(keyboardCovers(460, 400, false)).toBe(false)
  })
  it('מקלדת שמכסה את הדף', () => {
    expect(keyboardCovers(780, 460, false)).toBe(true)
  })
  it('באייפון כל הפרש נחשב', () => {
    expect(keyboardCovers(780, 735, true)).toBe(true)
  })
})
