import { describe, expect, it } from 'vitest'
import { completeOptions, numberAnswer } from '../src/tasks/choices'

describe('שאלה שהמורה כתב: האתר משלים תשובות שגויות', () => {
  const values = (options: string[]) => options.map((o) => numberAnswer(o)!.value)

  it('מזהה מספר עם יחידה, ולא תשובה במילים', () => {
    expect(numberAnswer('25 m/s')).toEqual({ value: 25, unit: ' m/s' })
    expect(numberAnswer('−3')).toEqual({ value: -3, unit: '' })
    expect(numberAnswer('1,500 N')).toEqual({ value: 1500, unit: ' N' })
    expect(numberAnswer('30°')).toEqual({ value: 30, unit: '°' })
    for (const text of ['', 'שמאלה', '1/2', '2:30', '3 × 4']) expect(numberAnswer(text)).toBeNull()
  })

  it.each([25, -3, 0, 0.004, 12000])('שלוש שגויות שונות מהנכונה (%d), עם אותה יחידה ומהקטן לגדול', (answer) => {
    const done = completeOptions([`${answer} m`, '', '', ''], 0, [5, 10], 1)!
    expect(done.options).toHaveLength(4)
    expect(done.options[done.right]).toBe(`${answer} m`)
    expect(done.options.every((o) => o.endsWith(' m'))).toBe(true)
    expect(new Set(values(done.options)).size).toBe(4)
    expect(values(done.options)).toEqual([...values(done.options)].sort((p, q) => p - q))
  })

  it('מה שהמורה כתב נשאר, ורק החסר מתווסף', () => {
    const done = completeOptions(['', '50 m', '25 m', ''], 2, [], 3)!
    expect(done.options).toHaveLength(4)
    expect(done.options).toContain('50 m')
    expect(done.options[done.right]).toBe('25 m')
    expect(values(done.options).filter((n) => n === 50)).toHaveLength(1)
  })

  it('לא משלים כשהנכונה במילים או כשכבר יש ארבע', () => {
    expect(completeOptions(['ימינה', '', ''], 0, [], 1)).toBeNull()
    expect(completeOptions(['1', '2', '3', '4'], 0, [], 1)).toBeNull()
  })
})
