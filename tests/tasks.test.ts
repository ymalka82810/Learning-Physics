import { Timestamp } from 'firebase/firestore'
import { afterEach, describe, expect, it } from 'vitest'
import { playable } from '../src/study/plan'
import { setG } from '../src/physics/dynamics'
import { checkAnswer, isClose, showAnswer } from '../src/questions/engine'
import { parseFormula, type Part } from '../src/questions/formulaParts'
import { calculate } from '../src/tasks/calc'
import { wrongAnswers, wrongProblem } from '../src/tasks/choices'
import { isClosed, reminderOf, timeLeft } from '../src/tasks/deadline'
import { LAWS, lawOf, showGiven, solveLaw } from '../src/tasks/laws'
import { rightCount } from '../src/tasks/grade'
import { drawItems, isDone, questionOf, type Item, type Task, helpOff } from '../src/tasks/tasks'

const text = (parts: Part[]): string =>
  parts
    .map((p) =>
      p.kind === 'text' ? p.text : p.kind === 'fraction' ? `${text(p.top)}|${text(p.bottom)}` : p.kind === 'root' ? text(p.inside) : `${p.top}|${p.bottom}`,
    )
    .join(' ')

describe('המחשבון של המורה', () => {
  it.each([
    ['60÷5', 12],
    ['2+3×4', 14],
    ['(2+3)×4', 20],
    ['10-4-3', 3],
    ['100÷5÷2', 10],
    ['-3²', -9],
    ['(-3)²', 9],
    ['2^3^2', 512],
    ['√(9+16)', 5],
    ['√16×2', 8],
    ['2(3+4)', 14],
    ['5×-2', -10],
    ['1,500÷3', 500],
    ['2,5×2', 5],
    ['0.1+0.2', 0.3],
    ['100 * sin 30', 50],
    ['10*cos60', 5],
    ['60:5', 12],
  ])('%s = %d', (exercise, value) => expect(calculate(exercise)?.value).toBeCloseTo(value, 9))
  it.each(['', '5+', '(2', '2)', '5÷0', '√(-4)', 'abc', '3..4', '1 2'])('לא תרגיל: "%s"', (exercise) => expect(calculate(exercise)).toBeNull())
  it('מבדיל בין תרגיל למספר', () => {
    expect(calculate('-12')?.exercise).toBe(false)
    expect(calculate('12÷4')?.exercise).toBe(true)
  })
  it('מה שמוצג שווה למה שחושב, ותמיד עם קו שבר', () => {
    for (const exercise of ['60÷5', '(2+3)÷(4-1)', '(1÷2+3)×4', '100÷5÷2', '2×(3÷4)²', '√(2×20÷10)', '5-(3-1)', '3+-5', '√((1÷4+2)×8)', '(-5)²+1', '(2×3)^2', '4÷(2÷3)']) {
      const sum = calculate(exercise)!
      expect(text(parseFormula(sum.math)), exercise).not.toContain('/')
      const back = sum.math.replace(/[²³]/g, (d) => (d === '²' ? '^2' : '^3'))
      expect(calculate(back)?.value, `${exercise} → ${sum.math}`).toBeCloseTo(sum.value, 9)
    }
  })
})

describe('הנוסחאות', () => {
  it.each<[string, string, Record<string, number>, number]>([
    ['steady', 'v', { Δx: 60, t: 5 }, 12],
    ['speed-up', 'a', { v: 20, 'v₀': 5, t: 3 }, 5],
    ['speed-up', 'v₀', { v: 20, a: 5, t: 3 }, 5],
    ['distance', 'Δx', { 'v₀': 5, a: 2, t: 4 }, 36],
    ['distance', 't', { 'v₀': 10, a: -2, Δx: 16 }, 2],
    ['distance', 'a', { 'v₀': 5, t: 4, Δx: 36 }, 2],
    ['no-time', 'v', { 'v₀': 6, a: 2, Δx: 16 }, 10],
    ['no-time', 'a', { 'v₀': 20, v: 0, Δx: 50 }, -4],
    ['fall-time', 't', { h: 45, g: 10 }, 3],
    ['fall-speed', 'v', { h: 20, g: 10 }, 20],
    ['throw-up', 'h', { 'v₀': 20, g: 10 }, 20],
    ['throw-time', 't', { 'v₀': 20, g: 10 }, 2],
    ['throw-far', 'Δx', { 'v₀': 8, h: 20, g: 10 }, 16],
    ['second-law', 'm', { ΣF: 30, a: 5 }, 6],
    ['weight', 'W', { m: 7, g: 10 }, 70],
    ['friction', 'μ', { f: 20, N: 50 }, 0.4],
    ['slope-pull', 'F', { m: 4, g: 10, θ: 30 }, 20],
    ['slope-normal', 'N', { m: 4, g: 10, θ: 60 }, 20],
    ['slope-slide', 'a', { g: 10, θ: 30, μ: 0 }, 5],
  ])('%s: %s', (id, find, values, answer) => expect(solveLaw(lawOf(id)!, find, values)!.value).toBeCloseTo(answer, 6))

  // מתחילים ממספרים שמתאימים זה לזה, ומחשבים מהם כל גודל בחזרה
  it.each(LAWS.map((l) => [l.name, l] as const))('%s: כל הכיוונים מתאימים זה לזה', (_, law) => {
    const start: Record<string, number> = { Δx: 100, v: 25, 'v₀': 5, a: 3, t: 4, h: 20, g: 10, m: 4, ΣF: 12, N: 30, f: 6, μ: 0.2, θ: 40, F: 20, W: 40, R: 5, 'aᵣ': 8, ω: 3, 'T\u2060': 4, 'f\u2060': 0.5, 'ΣF\u2060': 12 }
    const [first] = Object.keys(law.find)
    const values = { ...start, [first!]: solveLaw(law, first!, start)!.value }
    for (const sign of Object.keys(law.find)) expect(solveLaw(law, sign, values)?.value, sign).toBeCloseTo(values[sign]!, 6)
  })
  it('נתונים שלא מתאימים לא נותנים תשובה', () => {
    expect(solveLaw(lawOf('steady')!, 'v', { Δx: 60, t: 0 })).toBeNull()
    expect(solveLaw(lawOf('steady')!, 't', { Δx: -60, v: 5 })).toBeNull()
    expect(solveLaw(lawOf('no-time')!, 'v', { 'v₀': 5, a: -10, Δx: 50 })).toBeNull()
    expect(solveLaw(lawOf('steady')!, 'v', { Δx: 60 })).toBeNull()
  })
  it('מספרים שליליים מוצבים בסוגריים', () => {
    const sum = solveLaw(lawOf('speed-up')!, 'v', { 'v₀': 20, a: -3, t: 4 })!
    expect(sum.value).toBe(8)
    expect(sum.math).toBe('20 + (−3) · 4')
    expect(showGiven({ sign: 'a', name: '', unit: 'm/s²' }, -3)).toBe('a = −3 m/s²')
  })
})

const law: Item = { kind: 'own', by: 'law', text: '', seed: 5, law: 'steady', find: 'v', values: { Δx: 100, t: 3 }, wrong: null }
const words: Item = { kind: 'own', by: 'words', text: 'איזה כוח?', seed: 5, options: ['כובד', 'חיכוך', 'נורמלי', 'מתיחות'] }

describe('שאלות במטלה', () => {
  afterEach(() => setG(10))
  it('כמויות: הנתונים מוצגים, והתשובה מתקבלת גם בעיגול', () => {
    const q = questionOf(law)!
    expect(q.math).toEqual(['Δx = 100 m', 't = 3 s', 'v = ?'])
    expect(q.unit).toBe('מטר לשנייה')
    expect(checkAnswer(q, 33.3).correct).toBe(true)
    expect(checkAnswer(q, 33).correct).toBe(true)
    expect(checkAnswer(q, 32).correct).toBe(false)
  })
  it('תרגיל בלי מילים הוא השאלה עצמה', () => {
    expect(questionOf({ kind: 'own', by: 'sum', text: '', seed: 1, sum: '60÷5', unit: '', wrong: null })!.math).toEqual(['60 / 5'])
    expect(questionOf({ kind: 'own', by: 'sum', text: 'כמה?', seed: 1, sum: '60÷5', unit: '', wrong: null })!.math).toBeUndefined()
  })
  it('אמריקאית במילים: ארבע תשובות ורק הראשונה נכונה', () => {
    const q = questionOf(words)!
    expect(q.choices!.map((c) => c.label).sort()).toEqual([...(words as { options: string[] }).options].sort())
    for (const c of q.choices!) expect(checkAnswer(q, c.value).correct).toBe(c.label === 'כובד')
  })
  it('שאלה או נוסחה שכבר לא קיימת לא מפילה את המטלה', () => {
    expect(questionOf({ kind: 'site', subtopicId: 'x', templateId: 'y', seed: 1, american: false })).toBeNull()
    expect(questionOf({ ...law, law: 'x' } as Item)).toBeNull()
  })
  // מספרים אמיתיים מכל התבניות באתר, וגם עם g אחר
  it.each([10, 9.8] as const)('כל שאלה באתר יכולה להיות אמריקאית, g = %d', (g) => {
    setG(g)
    for (const s of playable)
      for (const t of s.templates)
        for (let seed = 1; seed <= 25; seed++) {
          const q = questionOf({ kind: 'site', subtopicId: s.id, templateId: t.id, seed, american: true })!
          expect(new Set(q.choices!.map((c) => c.label)).size, `${t.id}/${seed}`).toBe(4)
          expect(q.choices!.filter((c) => checkAnswer(q, c.value).correct), `${t.id}/${seed}`).toHaveLength(1)
          // וגם אצל מי שמחשב לפי g אחר, אף תשובה שגויה לא מתקבלת
          expect(q.choices!.filter((c) => q.otherG.some((o) => isClose(c.value, o.value)) && !isClose(c.value, q.answer)), `${t.id}/${seed}`).toEqual([])
        }
  }, 30_000) // עוברת על כל השאלות באתר: במחשב של GitHub זה עובר את 5 השניות
  it('תשובות שגויות גם כשהתשובה היא אפס, שלילית או קטנה מאוד', () => {
    for (const answer of [0, -8, 0.004, 1e6]) {
      const wrong = wrongAnswers(answer, [], 3)
      expect(wrong, String(answer)).toHaveLength(3)
      expect(wrongProblem(answer, wrong)).toBeNull()
      expect(wrong.some((w) => isClose(w, answer))).toBe(false)
    }
    expect(showAnswer(0.004)).toBe('0.004')
  })
  it('בודק את התשובות השגויות שהמורה כתב', () => {
    expect(wrongProblem(12, [6, null, 24])).toContain('למלא')
    expect(wrongProblem(12, [6, 12.05, 24])).toContain('קרובה')
    expect(wrongProblem(12, [6, 6, 24])).toContain('זהות')
  })
  it('מהאתר: סוגים שונים קודם, ומהקלה לקשה', () => {
    const subtopic = playable.find((s) => s.templates.length >= 3)!
    const items = drawItems(subtopic, 'mixed', 3, [], false)
    expect(new Set(items.map((i) => i.templateId)).size).toBe(3)
    expect(drawItems(subtopic, 'mixed', 10, [], true)).toHaveLength(10)
  })
})

describe('זמן', () => {
  const HOUR = 3_600_000
  const at = 1_800_000_000_000
  const task = (due: number | null): Task => ({ id: 't', title: '', items: [law, words], due: due === null ? null : Timestamp.fromMillis(due), createdAt: null })
  it('מצב המטלה', () => {
    expect(isDone(task(null), undefined)).toBe(false)
    expect(isDone(task(null), { results: [2, 0], misses: [] })).toBe(true)
    expect(rightCount({ items: [law, law, law] }, { results: [2, 1, 0], misses: [] })).toBe(2)
  })
  it('נסגרת בדיוק בזמן, ובלי זמן לא נסגרת', () => {
    expect(isClosed(task(at), at - 1)).toBe(false)
    expect(isClosed(task(at), at)).toBe(true)
    expect(isClosed(task(null), at)).toBe(false)
  })
  it.each([
    [25, null],
    [24, 0],
    [4, 0],
    [3, 1],
    [0.6, 1],
    [0.5, 2],
    [0.01, 2],
    [0, null],
    [-1, null],
  ])('%d שעות לפני הסיום: תזכורת %s', (hours, reminder) => expect(reminderOf(task(at), at - hours * HOUR)).toBe(reminder))
  it('בלי הגבלת זמן אין תזכורת', () => expect(reminderOf(task(null), at)).toBeNull())
  it.each([
    [5 * HOUR + 1, '5 שעות'],
    [2 * HOUR, 'שעתיים'],
    [HOUR, 'שעה'],
    [HOUR / 2, '30 דקות'],
    [70_000, 'דקה'],
    [5_000, 'דקה'],
  ])('נשארו %d', (left, shown) => expect(timeLeft(at + left, at)).toBe(shown))
})

describe('עזרה במטלה', () => {
  it('כתוב מה כבוי', () => {
    expect(helpOff({})).toBe('')
    expect(helpOff({ noHints: true })).toBe('בלי רמזים')
    expect(helpOff({ noFormulas: true })).toBe('בלי נוסחאות')
    expect(helpOff({ noHints: true, noFormulas: true })).toBe('בלי רמזים ובלי נוסחאות')
  })
})
