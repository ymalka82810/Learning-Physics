import { describe, expect, it } from 'vitest'
import { bonuses } from '../content/understanding/bonus'
import { events } from '../content/understanding/events'
import { ABSTRACT, PICTURES } from '../content/understanding/pictures'
import { allUnderstanding } from '../src/understanding/subtopic'

const items = [...allUnderstanding, ...[...bonuses, ...events].flatMap((b) => b.items)]

describe('ציורים לשאלות הבנה', () => {
  it('לכל שאלה שמזכירה משהו יש ציור', () => {
    const missing = items.filter((i) => i.kind !== 'guess' && !(i.kind === 'choice' && i.scene?.().graph))
      .filter((i) => !PICTURES[i.id] && !ABSTRACT.includes(i.id))
    expect(missing.map((i) => i.id)).toEqual([])
  })

  it('אין ציור לשאלה שלא קיימת', () => {
    const ids = new Set(items.map((i) => i.id))
    expect([...Object.keys(PICTURES), ...ABSTRACT].filter((id) => !ids.has(id))).toEqual([])
  })
})
