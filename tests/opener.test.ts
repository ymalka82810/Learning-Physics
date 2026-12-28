import { describe, expect, it } from 'vitest'
import { DROP_SECONDS, openers } from '../content/openers'
import { findSubtopic } from '../content/topics'
import { textOn } from './scene-text'

describe('שאלות הפתיחה', () => {
  it.each(Object.entries(openers))('%s: שייכת לתת נושא קיים, עם נוסחה מההסבר שלו', (id, opener) => {
    const { subtopic } = findSubtopic(id)!
    expect(subtopic.lesson.formulas.map((f) => f.math)).toContain(opener.formula.math)
    expect(opener.options[opener.right]).toBeDefined()
    expect(new Set(opener.options).size).toBe(opener.options.length)
  })

  it('בלי אוויר שני הכדורים מגיעים יחד', () => {
    const opener = openers['fall-1']!
    expect(opener.options[opener.right]).toBe('שניהם יחד')
    expect(textOn(opener.scene(), DROP_SECONDS)).toEqual(expect.arrayContaining(['1 kg', '10 kg']))
  })
})
