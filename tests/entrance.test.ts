import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { topics } from '../content/topics'
import { scenes } from '../src/story/entrance/scenes'
import { LENGTH } from '../src/story/entrance/sketch'

const subtopics = topics.flatMap((t) => t.subtopics.map((s) => s.id))
const at = (id: string, t: number) => renderToStaticMarkup(createElement('svg', null, scenes[id]!.draw(t)))

describe('אנימציות הכניסה לשלב', () => {
  // הסימונים בנוסחאות נקראים מההגדרות שבדפדפן
  beforeAll(() => vi.stubGlobal('localStorage', { getItem: () => null }))

  it('לכל תת נושא יש סצנה משלו, ואין סצנות מיותרות', () => {
    expect(Object.keys(scenes).sort()).toEqual([...subtopics].sort())
  })
  it.each(subtopics)('%s: מצוירת תקין בכל רגע, וזזה', (id) => {
    for (let t = 0; t <= LENGTH; t += 0.05) expect(at(id, t)).not.toMatch(/NaN|undefined|Infinity|--/)
    expect(at(id, LENGTH / 2)).not.toBe(at(id, 0))
  })
  it('הנוסחה בכל סצנה מופיעה גם בהסבר של הנושא', () => {
    for (const s of topics.flatMap((t) => t.subtopics))
      expect(s.lesson.formulas.map((f) => f.math)).toContain(scenes[s.id]!.formula)
  })
  it('בתאוצה קבועה ממנוחה המרווחים הם 1, 3, 5', () => {
    const dots = [...at('velocity-5', 1.6).matchAll(/class="dot" cx="([\d.]+)"/g)].map((m) => Number(m[1]))
    const gaps = dots.slice(1).map((x, i) => x - dots[i]!)
    expect(gaps.map((g) => g / gaps[0]!)).toEqual([1, 3, 5].map((n) => expect.closeTo(n)))
  })
})
