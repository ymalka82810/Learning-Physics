import { describe, expect, it } from 'vitest'
import { unitText } from '../src/questions/unitText'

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
})
