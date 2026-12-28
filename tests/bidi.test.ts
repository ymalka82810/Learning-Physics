import { describe, expect, it } from 'vitest'
import { bonuses } from '../content/understanding/bonus'
import { events } from '../content/understanding/events'
import { openers } from '../content/openers'
import { allUnderstanding } from '../src/understanding/subtopic'

// מספר ויחידה באנגלית בתוך משפט בעברית מתהפכים על המסך, אלא אם עוטפים אותם ב־\u2066 וב־\u2069
const flips = /(?<![\u2066\w.])\d[\d.,]* (m\/s²?|km\/h|N|kg|km|m|s)(?![A-Za-z0-9])/

const texts = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(texts) : []

describe('כיוון הכתיבה', () => {
  it('מספר עם יחידה באנגלית עטוף בתוך משפט בעברית', () => {
    const found = texts([allUnderstanding, bonuses, events, openers]).filter((text) => /[א-ת]/.test(text) && flips.test(text))
    expect([...new Set(found)]).toEqual([])
  })
})
