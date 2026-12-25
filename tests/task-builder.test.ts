import { describe, expect, it } from 'vitest'
import { insights } from '../src/tasks/makeInsights'
import { areaUnder, graphProblem, readGraph, shownPoints, valueAt, type TaskGraph } from '../src/tasks/graph'
import { examGrade, type Sheet } from '../src/tasks/exams'
import { copyGroup, describe as describeItems, groupsOf, hideLinked, isCarried, moveGroup, numberOf, relink, removeItem, stemOf } from '../src/tasks/parts'
import { questionOf, type GraphItem, type Item, type LawItem } from '../src/tasks/tasks'

/** מהירות: 0 עד 10 ב־4 שניות, קבועה עד 6, ויורדת ל־(‎-10) ב־10 */
const v: TaskGraph = { kind: 'v', vector: true, points: [{ t: 0, v: 0 }, { t: 4, v: 10 }, { t: 6, v: 10 }, { t: 10, v: -10 }] }

describe('גרף של מורה', () => {
  it('ערך, שיפוע ושטח', () => {
    expect(valueAt(v.points, 2)).toBe(5)
    expect(readGraph(v, 'value', 8, 0)?.value).toBe(0)
    expect(readGraph(v, 'slope', 0, 4)?.value).toBe(2.5)
    expect(readGraph(v, 'slope', 6, 10)?.value).toBe(-5)
    // 20 + 20 + 10 − 10
    expect(readGraph(v, 'area', 0, 10)?.value).toBe(40)
  })
  it('בסקלרי: גודל המהירות והדרך, ולא ההעתק', () => {
    const scalar: TaskGraph = { ...v, vector: false }
    expect(readGraph(scalar, 'value', 10, 0)?.value).toBe(10)
    expect(valueAt(shownPoints(scalar), 8)).toBe(0)
    expect(readGraph(scalar, 'area', 0, 10)?.value).toBe(60)
  })
  it('בגרף מקום סקלרי הדרך מצטברת', () => {
    const x: TaskGraph = { kind: 'x', vector: false, points: [{ t: 0, v: 2 }, { t: 2, v: 8 }, { t: 5, v: -1 }] }
    expect(shownPoints(x).map((p) => p.v)).toEqual([0, 6, 15])
    expect(readGraph(x, 'slope', 2, 5)?.value).toBe(3)
    expect(readGraph({ ...x, vector: true }, 'slope', 2, 5)?.value).toBe(-3)
  })
  it('קפיצה בגרף תאוצה', () => {
    const points = [{ t: 0, v: 2 }, { t: 3, v: 2 }, { t: 3, v: -1 }, { t: 5, v: -1 }]
    expect(valueAt(points, 3)).toBe(-1)
    expect(areaUnder(points, 0, 5)).toBe(4)
  })
  it('לא שואלים מה שאין לו תשובה אחת', () => {
    expect(readGraph(v, 'slope', 2, 8)).toBeNull()
    expect(readGraph(v, 'value', 11, 0)).toBeNull()
    expect(graphProblem({ ...v, points: [{ t: 2, v: 1 }, { t: 1, v: 1 }] })).not.toBeNull()
  })
})

const own = { kind: 'own' as const, text: '', seed: 1, by: 'law' as const, wrong: null }
/** א: v = 60/5. ב: a = (v − 0)/4. ג: ΣF = 2·a */
const first: LawItem = { ...own, id: 'one', law: 'steady', find: 'v', values: { Δx: 60, t: 5 } }
const second: LawItem = { ...own, id: 'two', part: true, law: 'speed-up', find: 'a', values: { v: 0, 'v₀': 0, t: 4 }, from: { v: 'one' } }
const third: LawItem = { ...own, id: 'three', part: true, law: 'second-law', find: 'ΣF', values: { m: 2, a: 0 }, from: { a: 'two' } }
const items = relink([first, second, third])
const sheet = (...answers: number[]): Sheet => ({ startedAt: null, answers: Object.fromEntries(answers.map((a, i) => [i, a])) })

describe('שאלה בסעיפים', () => {
  it('הסעיף מחשב מהתשובה של הקודם, ומתעדכן כשמתקנים אותו', () => {
    expect(items.map((i) => questionOf(i)!.answer)).toEqual([12, 3, 6])
    const fixed = relink([{ ...first, values: { Δx: 100, t: 5 } }, ...items.slice(1)])
    expect(fixed.map((i) => questionOf(i)!.answer)).toEqual([20, 5, 10])
  })
  it('מספרים: סעיפים של אותה שאלה, ואחריה השאלה הבאה', () => {
    const all: Item[] = [...items, { ...first, id: 'next' }]
    expect(all.map((_, i) => numberOf(all, i))).toEqual(['1 א׳', '1 ב׳', '1 ג׳', '2'])
  })
  it('במבחן לא מגלים את התשובה הקודמת', () => {
    const shown = hideLinked(items, 1)!
    expect(shown.text).toContain('את v לוקחים מהתשובה שלכם לסעיף א׳')
    expect(shown.math!.join(' ')).not.toContain('12')
  })
  it('טעות נגררת מתקבלת לאורך כל הסעיפים', () => {
    // טעה בא (10), והמשיך נכון: a = 2.5, ΣF = 5
    expect(isCarried(items, sheet(10, 2.5, 5).answers, 1)).toBe(true)
    expect(isCarried(items, sheet(10, 2.5, 5).answers, 2)).toBe(true)
    expect(examGrade(items, sheet(10, 2.5, 5))).toBe(67)
    expect(examGrade(items, sheet(10, 4, 5))).toBe(0)
    expect(examGrade(items, sheet(12, 3, 6))).toBe(100)
  })
  it('קישור לסעיף שנמחק נעלם, והמספר נשאר', () => {
    const [left] = relink([items[1]!]) as LawItem[]
    expect(left!.from).toBeUndefined()
    expect(left!.part).toBeUndefined()
    expect(left!.values.v).toBe(12)
  })
})

describe('תמונת מצב למורה', () => {
  const answers = (score: number, ...wrong: string[]) => [{ score, wrong }]
  const found = insights(
    [
      { name: 'א', grade: 100, answers: answers(1) },
      { name: 'ב', grade: 40, answers: answers(0, '5', '5') },
      { name: 'ג', grade: 50, answers: answers(0, '5') },
      { name: 'ד', grade: null, answers: [] },
    ],
    1,
  )
  it('ממוצע, חציון ופיזור', () => {
    expect([found.average, found.median, found.graded]).toEqual([63, 50, 3])
    expect(found.bands.map((b) => b.count)).toEqual([1, 0, 0, 2])
    expect(found.struggling.map((s) => s.name)).toEqual(['ב', 'ג'])
  })
  it('שאלה קשה והטעות הנפוצה, בלי לספור אדם פעמיים', () => {
    expect(found.hard.map((q) => q.success)).toEqual([33])
    expect(found.questions[0]!.wrong).toEqual([{ label: '5', names: ['ב', 'ג'] }])
  })
})

describe('שאלה בסעיפים, כמו בספר', () => {
  const speed: TaskGraph = { kind: 'v', vector: true, points: [{ t: 0, v: 0 }, { t: 4, v: 20 }] }
  const a: GraphItem = { kind: 'own', id: 'a', by: 'graph', text: '', seed: 1, wrong: null, graph: speed, stemGraph: true, ask: 'slope', t1: 0, t2: 4, stem: { text: 'רכבת', graph: speed } }
  const b: LawItem = { kind: 'own', id: 'b', part: true, by: 'law', text: '', seed: 2, wrong: null, law: 'second-law', find: 'ΣF', values: { m: 2, a: 5 }, from: { a: 'a' } }
  const short: LawItem = { kind: 'own', id: 'c', by: 'law', text: '', seed: 3, wrong: null, law: 'second-law', find: 'a', values: { ΣF: 6, m: 3 } }
  const items: Item[] = [a, b, short]
  const law = (item: Item | undefined) => item as LawItem

  it('שאלות וסעיפים, והפתיח שייך לכל הסעיפים', () => {
    expect(groupsOf(items)).toEqual([[0, 1], [2]])
    expect(describeItems(items)).toBe('2 שאלות, 3 סעיפים')
    expect(stemOf(items, 1)?.text).toBe('רכבת')
    expect(stemOf(items, 2)).toBeUndefined()
    // הגרף כבר מוצג בפתיח
    expect(questionOf(a)?.scene).toBeUndefined()
  })
  it('שינוי הגרף בפתיח מעדכן את הסעיף שקורא ממנו ואת מי שממשיך אותו', () => {
    const faster: TaskGraph = { ...speed, points: [{ t: 0, v: 0 }, { t: 4, v: 40 }] }
    const next = relink([{ ...a, stem: { text: 'רכבת', graph: faster } }, b, short])
    expect(questionOf(next[0]!)?.answer).toBe(10)
    expect(questionOf(next[1]!)?.answer).toBe(20)
  })
  it('כשהגרף יורד מהפתיח הוא נשאר בסעיף', () => {
    const next = relink([{ ...a, stem: { text: 'רכבת' } }, b])[0] as GraphItem
    expect(next.stemGraph).toBeUndefined()
    expect(questionOf(next)?.scene).toBeDefined()
  })
  it('מחיקת הסעיף הראשון: הבא פותח את השאלה, עם הפתיח ובלי קישור', () => {
    const next = removeItem(items, 0)
    expect(groupsOf(next)).toEqual([[0], [1]])
    expect(stemOf(next, 0)?.text).toBe('רכבת')
    expect(law(next[0]).from).toBeUndefined()
    expect(questionOf(next[0]!)?.answer).toBe(10)
  })
  it('הזזה ושכפול של שאלה שלמה שומרים על הקישור', () => {
    const moved = moveGroup(items, 1, -1)
    expect(groupsOf(moved)).toEqual([[0], [1, 2]])
    expect(law(moved[2]).from).toEqual({ a: 'a' })
    expect(moveGroup(items, 0, -1)).toEqual(items)
    const copied = copyGroup(items, 0)
    expect(groupsOf(copied)).toEqual([[0, 1], [2, 3], [4]])
    const id = (copied[2] as GraphItem).id
    expect(id).not.toBe('a')
    expect(law(copied[3]).from).toEqual({ a: id })
  })
})
