import { describe, expect, it } from 'vitest'
import { topics } from '../content/topics'
import { parseFormula, splitUnits, type Part } from '../src/questions/formulaParts'
import { buildQuestion, checkAnswer, formatNumber, groupDigits, nextQuestion, parseAnswer, showAnswer, withCommas } from '../src/questions/engine'
import { G_OPTIONS, withG } from '../src/physics/dynamics'
import { practiceMission, sectionQuestion } from '../src/story/story'

const subtopics = topics.flatMap((t) => t.subtopics)
const templates = topics.flatMap((t) => t.subtopics).flatMap((s) => s.templates)

describe('הדגמה גרפית', () => {
  it('לכל שאלה, בכל רמה, יש אירוע לראות', () => {
    const missing = topics.flatMap((t) => t.subtopics).flatMap((s) => s.templates).filter((t) => !buildQuestion(t, 1).scene)
    expect(missing.map((t) => t.id)).toEqual([])
  })
})

describe('כל התבניות', () => {
  it('לכל תבנית ולכל תת נושא מזהה ייחודי', () => {
    const ids = [...templates.map((t) => t.id), ...topics.flatMap((t) => t.subtopics.map((s) => s.id))]
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(templates.map((t) => [t.id, t] as const))('%s: 500 גרסאות תקינות', (_id, source) => {
    for (let seed = 0; seed < 500; seed++) {
      const q = buildQuestion(source, seed)
      expect(q.answer).toBeGreaterThan(0)
      // תשובה נוחה: לכל היותר ספרה אחת אחרי הנקודה
      expect(Math.abs(q.answer * 10 - Math.round(q.answer * 10))).toBeLessThan(1e-6)
      expect(checkAnswer(q, q.answer).correct).toBe(true)
      const allText = [q.text, q.hint, ...q.solution.flatMap((s) => [s.text, s.math ?? ''])].join(' ')
      expect(allText).not.toMatch(/NaN|undefined|Infinity|(^|[ ־])1 שניות/)
      // השורה האחרונה בפתרון חייבת להגיע לאותה תשובה שהמנוע מצפה לה
      expect(q.solution.at(-1)?.math).toContain(`= ${formatNumber(q.answer)} `)
      for (const m of q.mistakes) expect(checkAnswer(q, m.value)).toEqual({ correct: false, explain: m.explain })
      // אותו זרע מחזיר אותה שאלה, וכך אפשר לשחזר דיווח של תלמיד
      expect(buildQuestion(source, seed).text).toBe(q.text)
    }
  })
})

describe('קריאת תשובות', () => {
  it.each([
    ['12', 12],
    [' 2.5 ', 2.5],
    ['2,5', 2.5],
    ['-3', -3],
    ['−3', -3],
    ['.5', 0.5],
    ['5,400', 5400],
    ['-1,234,567.8', -1234567.8],
    ['0,125', 0.125],
  ])('%s', (raw, value) => expect(parseAnswer(raw)).toBe(value))
  it.each(['', 'abc', '1.2.3', '5 מטר', '-'])('לא מספר: "%s"', (raw) => expect(parseAnswer(raw)).toBeNull())
})

it('התשובה כמו שהאתר מציג אותה תמיד מתקבלת, בכל ערך של g', () => {
  for (const g of G_OPTIONS)
    withG(g, () => {
      for (const t of templates)
        for (let seed = 0; seed < 40; seed++) {
          const { parts } = practiceMission(t.id).sections!
          for (const q of [buildQuestion(t, seed), ...parts.map((_, i) => sectionQuestion(practiceMission(t.id), i, seed))])
            expect(checkAnswer(q, parseAnswer(showAnswer(q.answer))!).correct, `${t.id} ${seed} g=${g}: ${q.answer}`).toBe(true)
        }
    })
}, 60_000)

describe('פסיקים במספרים', () => {
  it.each([
    ['400', '400'],
    ['5400', '5,400'],
    ['-1234567.8912', '-1,234,567.8912'],
    ['0.12345', '0.12345'],
    ['F = 21000 N', 'F = 21,000 N'],
    ['5,400', '5,400'],
  ])('%s', (text, shown) => expect(groupDigits(text)).toBe(shown))

  it('בשדה תשובה נשארת כל ספרה שהוקלדה', () => {
    expect(withCommas('0.0000694444')).toBe('0.0000694444')
    expect(withCommas('12345.33333333')).toBe('12,345.33333333')
  })
  it('בתשובה ובכל טקסט של שאלה', () => {
    expect(formatNumber(-36000.5)).toBe('−36,000.5')
    for (const t of templates)
      for (let seed = 0; seed < 100; seed++) {
        const q = buildQuestion(t, seed)
        const all = [q.text, q.hint, ...q.solution.flatMap((s) => [s.text, s.math ?? '']), ...q.mistakes.map((m) => m.explain)]
        expect(all.join(' ')).not.toMatch(/\d{4}/)
      }
  })
})

describe('שאלה הבאה', () => {
  const meeting = subtopics.find((s) => s.id === 'velocity-4')!
  it('מכבדת את רמת הקושי ולא חוזרת על אותה שאלה', () => {
    let previous = nextQuestion(meeting, 'easy')!
    for (let i = 0; i < 50; i++) {
      const q = nextQuestion(meeting, 'easy', previous)!
      expect(q.difficulty).toBe('easy')
      expect(q.text).not.toBe(previous.text)
      previous = q
    }
  })
  it('מחזירה כלום כשאין תבנית ברמה הזאת', () => {
    expect(nextQuestion(meeting, 'challenge')).toBeNull()
  })
})

describe('דפי ההסבר', () => {
  it.each(subtopics.map((s) => [s.id, s.lesson] as const))('%s: מלא, והנוסחה החיה תקינה בכל הטווח', (_id, lesson) => {
    for (const list of [lesson.idea, lesson.formulas, lesson.symbols, lesson.changes]) expect(list.length).toBeGreaterThan(0)
    const inputs = Object.entries(lesson.explore.inputs)
    for (const [, i] of inputs) {
      expect(i.start).toBeGreaterThanOrEqual(i.min)
      expect(i.start).toBeLessThanOrEqual(i.max)
    }
    // כל צירוף של קצה תחתון, התחלה וקצה עליון
    for (let k = 0; k < 3 ** inputs.length; k++) {
      const n = Object.fromEntries(
        inputs.map(([key, i], at) => [key, [i.min, i.start, i.max][Math.floor(k / 3 ** at) % 3]!]),
      )
      const value = lesson.explore.result.value(n)
      expect(Number.isFinite(value) && value >= 0, JSON.stringify(n)).toBe(true)
      const shown = lesson.explore.math(n)
      expect(shown).toContain(`= ${formatNumber(value)} `)
    }
  })
})

describe('הצגת נוסחה', () => {
  it('הופכת חלוקה לשבר, עם סוגריים רק במקום שצריך', () => {
    expect(parseFormula('t = 300 / (20 + 10)')).toEqual([
      { kind: 'text', text: 't' },
      { kind: 'text', text: '=' },
      {
        kind: 'fraction',
        top: [{ kind: 'text', text: '300' }],
        bottom: ['20', '+', '10'].map((text) => ({ kind: 'text', text })),
      },
    ])
  })
  it('שורש, ויחידות עם חלוקה', () => {
    expect(parseFormula('√(9 + 16) = 5 m/s')).toEqual([
      { kind: 'root', inside: ['9', '+', '16'].map((text) => ({ kind: 'text', text })) },
      ...['=', '5'].map((text) => ({ kind: 'text', text })),
      { kind: 'unit', top: 'm', bottom: 's' },
    ])
  })
  it('בשום נוסחה באתר לא נשאר קו נטוי', () => {
    const slashes = (parts: Part[]): string[] =>
      parts.flatMap((p) =>
        p.kind === 'text' ? (/[/½]/.test(p.text) ? [p.text] : []) : p.kind === 'root' ? slashes(p.inside) : p.kind === 'fraction' ? [...slashes(p.top), ...slashes(p.bottom)] : [],
      )
    for (const { lesson, templates } of subtopics) {
      const start = Object.fromEntries(Object.entries(lesson.explore.inputs).map(([key, i]) => [key, i.start]))
      const lines = [
        ...lesson.formulas.map((x) => x.math),
        lesson.explore.math(start),
        ...templates.flatMap((t) => [1, 2, 3].flatMap((seed) => buildQuestion(t, seed).solution.map((s) => s.math ?? ''))),
      ]
      for (const line of lines) expect(slashes(parseFormula(line)), line).toEqual([])
    }
  })
  it('יחידות בתוך משפט', () => {
    expect(splitUnits('מטר לשנייה בריבוע (m/s²)')).toEqual(['מטר לשנייה בריבוע (', { kind: 'unit', top: 'm', bottom: 's²' }, ')'])
    expect(splitUnits('v [km/h]')).toEqual(['v [', { kind: 'unit', top: 'km', bottom: 'h' }, ']'])
    expect(splitUnits('5 m')).toEqual(['5 m'])
  })
})
