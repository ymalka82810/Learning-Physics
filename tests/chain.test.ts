import { describe, expect, it } from 'vitest'
import { givensOf, leadText, listable, recapText, solve, startProblem, whatIfKeys } from '../src/tasks/chain/engine'
import { TOPICS, topicOf } from '../src/tasks/chain/topics'
import { graphStep, newStep } from '../src/tasks/chain/SectionForm'
import { newStart } from '../src/tasks/chain/StartForm'
import type { Name, Start, Step } from '../src/tasks/chain/types'

const begin = (topic: string, values: Record<string, number> = {}, more: Partial<Start> = {}): Start => {
  const t = topicOf(topic)!
  return { topic, story: t.story, names: t.bodies.map((b) => b.start), values: { ...Object.fromEntries(t.fields.map((x) => [x.key, x.start])), ...values }, ...(topic.startsWith('graph') && { points: [{ t: 0, v: 0 }, { t: 5, v: 10 }, { t: 9, v: 10 }, { t: 14, v: -10 }] }), ...more }
}
const step = (asks: string[], end?: [string, number?], more: Partial<Step> = {}): Step => ({ type: 'ask', asks, mode: 'type', ...(end && { end: { id: end[0], value: end[1] ?? 0 } }), ...more })
const change = (id: string, values: Record<string, number>, asks: string[], end?: [string, number?], more: Partial<Step> = {}): Step => step(asks, end, { type: 'change', change: { id, values }, ...more })
/** התשובות של כל סעיף, או הסיבה שהוא לא אפשרי */
const run = (start: Start, steps: Step[], g = 10) => solve(start, steps, g).map((s) => s.problem ?? s.answers.map((a) => Number(a.value.toFixed(3))))

describe('שאלות בסעיפים: תשובות ידועות', () => {
  it('רכב מאיץ, בולם עד עצירה ומאיץ שוב', () => {
    expect(run(begin('line'), [step(['v', 'x'], ['time', 5]), change('brake', { a: 1 }, ['dt', 'x'], ['stop']), change('accel', { a: 5 }, ['v', 'x', 'path', 'avgAll'], ['time', 10])])).toEqual([[10, 25], [10, 75], [50, 325, 325, 13]])
  })
  it('כל דרכי הסיום של קטע', () => {
    const s = begin('line', { x0: 5, v0: 10, a: 2 })
    expect(run(s, [step(['dt'], ['dist', 75])])).toEqual([[5]])
    expect(run(s, [step(['dt'], ['atPos', 80])])).toEqual([[5]])
    expect(run(s, [step(['dt'], ['speed', 20])])).toEqual([[5]])
    expect(run(s, [step(['v'], ['time', 2]), step(['dt', 'v'], ['atTime', 5])])).toEqual([[14], [3, 20]])
  })
  it('גוף שמאט לא ממשיך אחרי העצירה, ובתאוצה קבועה שאינה בלימה הוא חוזר', () => {
    expect(run(begin('line', { v0: 10, a: -2 }), [step(['x'], ['time', 8])])[0]).toMatch(/נעצר לאחר 5 s/)
    // עולה 25 מטר וחוזר 9
    expect(run(begin('line', { v0: 10, a: 0 }), [change('free', { a: -2 }, ['dx', 'path', 'v'], ['time', 8])])).toEqual([[16, 34, -6]])
  })
  it('העתק בכמה זמנים, ובין זמן לזמן', () => {
    expect(run(begin('line'), [step(['list:dx', 'between:dx'], ['time', 10], { times: [3, 5, 10] })])).toEqual([[9, 25, 100, 16, 75]])
    expect(run(begin('line'), [step(['list:dx'], ['time', 5], { times: [3, 6] })])[0]).toMatch(/6 s.*נמשך רק 5 s/)
  })
  it('גרף מהירות: שטח, שיפוע ודרך עם חזרה', () => {
    // 0-5: 25 מטר. 5-9: 40. 9-14: עולה 12.5 וחוזר 12.5
    expect(run(begin('graph'), [step(['x', 'a'], ['time', 5]), step(['dx'], ['atTime', 9]), step(['dx', 'path', 'a'], ['atTime', 14])])).toEqual([[25, 2], [40], [0, 90, -4]])
    expect(run(begin('graph'), [step(['a'], ['time', 9])])[0]).toMatch(/השיפוע של הגרף משתנה/)
    expect(run(begin('graph'), [step(['x'], ['time', 20])])[0]).toMatch(/הגרף נגמר ב־14 s/)
  })
  it('גרף מקום: מקום, העתק, דרך ומהירות, עם חזרה', () => {
    // 0-4: מ־2 ל־10. 4-6: עומד. 6-10: חוזר ל־−2
    const points = [{ t: 0, v: 2 }, { t: 4, v: 10 }, { t: 6, v: 10 }, { t: 10, v: -2 }]
    const s = begin('graphx', {}, { points })
    expect(run(s, [step(['x', 'v'], ['time', 4]), step(['v'], ['atTime', 6]), step(['dx', 'path', 'v', 'dxAll'], ['atTime', 10])])).toEqual([[10, 2], [0], [-12, 20, -3, -4]])
    expect(run(s, [step(['v'], ['time', 8])])[0]).toMatch(/השיפוע של הגרף משתנה/)
    // בסקלרי רואים דרך מצטברת: 8, 8, 20
    const way = { ...s, view: { vector: false } }
    // בקטע מ־4 עד 10: דרך 12 ב־6 שניות. כולל המנוחה אין שיפוע אחד
    expect(run(way, [step(['path', 'v'], ['time', 4]), step(['path', 'avg'], ['atTime', 10])])).toEqual([[8, 2], [20, 2]])
    expect(run(way, [step(['x'], ['time', 4])])[0]).toMatch(/לא רואים את הכיוון/)
    expect(startProblem(begin('graphx', {}, { points: [{ t: 0, v: 0 }, { t: 2, v: 1 }, { t: 2, v: 5 }] }))).toMatch(/אין קפיצות/)
  })
  it('גרף תאוצה: ערך, שינוי במהירות ומהירות בסוף', () => {
    const points = [{ t: 0, v: 2 }, { t: 3, v: 2 }, { t: 3, v: -4 }, { t: 5, v: -4 }]
    expect(run(begin('grapha', { v0: 1 }, { points }), [step(['a', 'dv', 'v'], ['time', 3]), step(['a', 'dv', 'v'], ['atTime', 5])])).toEqual([[2, 6, 7], [-4, -8, -1]])
  })
  it('גרף כוח: כוח ותאוצה', () => {
    const points = [{ t: 0, v: 0 }, { t: 4, v: 12 }]
    expect(run(begin('graphF', { m: 3 }, { points }), [step(['F', 'a'], ['time', 2])])).toEqual([[6, 2]])
    expect(run(begin('graphF', { m: 3 }, { points, view: { vector: false } }), [step(['F'], ['time', 4])])).toEqual([[12]])
  })
  it('גרף מהירות סקלרי: גודל ודרך, בלי העתק', () => {
    const s = begin('graph', {}, { points: [{ t: 0, v: 4 }, { t: 4, v: -4 }], view: { vector: false } })
    expect(run(s, [step(['v', 'path'], ['time', 4])])).toEqual([[4, 8]])
    expect(run(s, [step(['dx'], ['time', 4])])[0]).toMatch(/לא רואים את הכיוון/)
  })
  it('שני גופים: מפגש, יציאה מאוחרת והמשך אחרי המפגש', () => {
    expect(run(begin('meet'), [step(['dt', '1x'], ['meet'])])).toEqual([[10, 200]])
    // השני יוצא 2 שניות אחרי: 20t = 300 − 10(t−2)
    expect(run(begin('meet', { wait: 2 }), [step(['dt', '1x'], ['meet'])])).toEqual([[10.667, 213.333]])
    expect(run(begin('meet', { v2: 30 }), [step(['dt'], ['meet'])])[0]).toMatch(/לא ייפגשו/)
    expect(run(begin('meet'), [step(['1x'], ['meet']), change('1steady', {}, ['gap'], ['time', 3])])).toEqual([[200], [90]])
  })
  it('זריקה אנכית: שיא, פגיעה וזריקה חוזרת', () => {
    expect(run(begin('vertical'), [step(['dt', 'y'], ['peak']), step(['dt', 'v'], ['ground'])])).toEqual([[1.5, 31.25], [2.5, 25]])
    expect(run(begin('vertical', { v0: 0, h0: 45 }), [step(['dt', 'v'], ['ground']), change('throw', { v: 20 }, ['top', 'dt'], ['ground'])])).toEqual([[3, 30], [20, 4]])
    expect(run(begin('vertical'), [step(['y'], ['time', 5])])[0]).toMatch(/פוגע בקרקע לאחר 4 s/)
  })
  it('זריקה אופקית ובזווית', () => {
    expect(run(begin('throw'), [step(['dt', 'x', 'vy', 'v', 'dir'], ['ground'])])).toEqual([[2, 20, -20, 22.361, 63.435]])
    expect(run(begin('throw', { h0: 0, v0: 20, angle: 30 }), [step(['dt', 'y'], ['peak']), step(['x'], ['ground'])])).toEqual([[1, 5], [34.641]])
    // המטרה מתקרבת במהירות 5 ממרחק 30, והכדור נוחת אחרי 2 שניות במרחק 20
    expect(run(begin('throw', { d: 30, u: -5 }), [step(['miss'], ['ground'])])).toEqual([[0]])
  })
  it('כוח וחיכוך: סטטי, קינטי, והמשך עם משטח אחר', () => {
    expect(run(begin('force', { x0: 7 }), [step(['a', 'v', 'x', 'f', 'sum', 'which'], ['time', 10]), change('surface', { mus: 0.25, mu: 0.15 }, ['a', 'v'], ['time', 5])])).toEqual([[2, 20, 107, 20, 20, 23], [2.5, 32.5]])
    const still = begin('force', { F: 25 })
    expect(run(still, [step(['a', 'f', 'fmax', 'which'])])).toEqual([[0, 25, 30, 15]])
    expect(leadText(still, step([], ['time', 5]), solve(still, [step([], ['time', 5])], 10)[0]!, 0)).toBe('הארגז נשאר במנוחה במשך 5 s.')
    // כוח בזווית 30° שמקטין את הנורמלי
    expect(run(begin('force', { angle: 30 }), [step(['N', 'a'])])).toEqual([[80, 1.864]])
    expect(run(begin('force', { F: 300, angle: 60 }), [step(['a'])])[0]).toMatch(/מתרומם/)
    // הכוח מפסיק, והחיכוך עוצר: v = 20, a = −2
    expect(run(begin('force'), [step(['v'], ['time', 10]), change('F', { F: 0 }, ['a', 'dt', 'dx'], ['stop']), step(['a', 'v'], ['time', 3])])).toEqual([[20], [-2, 10, 100], [0, 0]])
  })
  const willMove = (right: number) => ({ words: { text: 'האם הגוף יזוז?', options: ['כן', 'לא'], right } })
  it('״לא יזוז״ היא תשובה תקינה, בכל נושא ובכל דרך לסיים את הקטע', () => {
    const still: [string, Record<string, number>][] = [['force', { F: 20 }], ['slope', { angle: 10 }], ['rope', { F: 10 }], ['pulley', { m2: 1 }], ['stack', { F: 5, mus0: 0.3, mu0: 0.2 }], ['atwood', { m1: 4, m2: 4, h2: 2 }], ['lift', { a: 0 }]]
    for (const [id, values] of still)
      for (const end of topicOf(id)!.ends) {
        const start = begin(id, values)
        const steps = [step([], [end.id, end.start], willMove(1))]
        const done = solve(start, steps, 10)
        expect([id, end.id, done[0]!.problem, done[0]!.answers[0]?.value]).toEqual([id, end.id, null, 1])
        if (done[0]!.stays) expect(leadText(start, steps[0]!, done[0]!, 0)).toBe('')
      }
  })
  it('אחרי שהגוף לא זז השרשרת ממשיכה', () => {
    const start = begin('force', { F: 20 })
    const steps = [step([], ['dist', 30], willMove(1)), step(['f', 'a'], ['stop']), change('F', { F: 25 }, [], ['dist', 30], willMove(1)), change('F', { F: 60 }, ['a', 'dt', 'v'], ['dist', 50]), step(['x'], ['time', 1])]
    // 60 פחות חיכוך קינטי 20, חלקי 10
    expect(run(start, steps)).toEqual([[1], [20, 0], [1], [4, 5, 20], [72]])
    expect(solve(start, steps, 10)[3]!.answers[2]!.ask).toMatch(/מהי מהירות הארגז/)
    expect(run(start, [steps[0]!, { type: 'whatif', asks: [], mode: 'type', whatif: { how: 'set', key: 'F', value: 60, ask: 'a' } }])).toEqual([[1], [4]])
    // תלמיד שטעה בחיכוך עדיין מקבל את ההמשך
    expect(solve(start, steps, 10, { given: { '1:f': 5 } }).map((s) => s.problem)).toEqual([null, null, null, null, null])
    // מה שנמדד לאורך הקטע עדיין לא קיים
    expect(run(start, [step(['v'], ['dist', 30])])[0]).toMatch(/במנוחה.*לאחר משך זמן/)
  })
  it('מצב לא הגיוני: אזהרה בלבד כשהמורה כתב את התשובות', () => {
    const own = willMove(1)
    const crash = begin('line', { v0: 10, a: -2 })
    // בלי תשובות של המורה אין מה לשמור
    expect(solve(crash, [step(['x'], ['time', 8])], 10)[0]).toMatchObject({ problem: expect.stringMatching(/נעצר/) })
    const done = solve(crash, [step([], ['time', 8], own), step(['dt'], ['stop'])], 10)
    expect(done[0]).toMatchObject({ problem: null, warn: expect.stringMatching(/נעצר/) })
    expect(done[1]!.answers[0]!.value).toBe(5)
    // שינוי שלא ייתכן, גוף שמתרומם, ונתוני התחלה לא הגיוניים
    expect(solve(begin('line', { v0: 0, a: 0 }), [change('brake', { a: 2 }, [], ['stop'], own)], 10)[0]!.warn).toMatch(/להאט/)
    expect(solve(begin('force', { F: 500, angle: 60 }), [step([], ['time', 2], own)], 10)[0]!.warn).toMatch(/מתרומם/)
    const heavy = begin('atwood', { h1: 0 })
    expect(solve(heavy, [step([], ['time', 2], own)], 10)[0]).toMatchObject({ problem: null, warn: expect.stringMatching(/לא יזוז/) })
    expect(solve(heavy, [step(['T'])], 10)[0]!.problem).toMatch(/לא יזוז/)
    expect(givensOf(heavy, 10, [step([], undefined, own)]).length).toBeGreaterThan(3)
    // נתון שחסר עדיין עוצר
    expect(solve(begin('line', { v0: NaN }), [step([], ['time', 2], own)], 10)[0]).toMatchObject({ missing: true })
    expect(solve(crash, [step([], ['time', NaN], own)], 10)[0]).toMatchObject({ missing: true })
    expect(solve(crash, [step([], ['time', 8], own)], 10, { given: { '0:words': 0 } })[0]!.problem).toBeNull()
  })
  it('״האם הגוף יזוז?״ מוכנה, והאתר מחשב כן או לא', () => {
    const cases: [string, Record<string, number>, number][] = [['force', { F: 20 }, 1], ['force', { F: 40 }, 0], ['slope', { angle: 10 }, 1], ['slope', { angle: 30 }, 0], ['rope', { F: 10 }, 1], ['rope', { F: 50 }, 0], ['pulley', { m2: 1 }, 1], ['pulley', { m2: 4 }, 0], ['stack', { F: 5, mus0: 0.3, mu0: 0.2 }, 1], ['stack', { F: 60 }, 0]]
    for (const [id, values, right] of cases) {
      const steps = [step(['moves'], ['time', 1])]
      const start = begin(id, values)
      const done = solve(start, steps, 10)[0]!
      expect([id, values, done.problem, done.answers[0]?.value]).toEqual([id, values, null, right])
      expect(done.answers[0]!.words).toEqual(['כן', 'לא'])
      expect(leadText(start, steps[0]!, done, 0)).toMatch(/^נתבונן/)
    }
    const start = begin('force', { F: 20 })
    expect(solve(start, [step(['moves', 'f'], ['dist', 30])], 10)[0]!.answers.map((a) => a.ask)).toEqual(['האם הארגז יזוז?', expect.stringMatching(/החיכוך/)])
    expect(solve(begin('force', { v0: 3 }), [step(['moves'])], 10)[0]!.problem).toMatch(/כבר נע/)
    // הכוח כמעט שווה לחיכוך המרבי, ולכן g קובע
    expect(givensOf(begin('force', { F: 25 }), 10, [step(['moves'])]).join()).toMatch(/g =/)
  })
  it('השאלה במילים לא מגלה אם הגוף זז', () => {
    for (const F of [20, 60]) {
      const start = begin('force', { F })
      const steps = [step([], ['time', 5], willMove(1))]
      expect(leadText(start, steps[0]!, solve(start, steps, 10)[0]!, 0)).toBe('נתבונן בארגז במשך 5 s.')
    }
  })
  it('מישור משופע: יורד, עולה וחוזר, וממשיך למשטח אופקי', () => {
    expect(run(begin('slope', { mus: 0, mu: 0 }), [step(['a', 'N', 'v'], ['time', 2]), change('flat', { mus: 0.3, mu: 0.2 }, ['a', 'dx'], ['stop'])])).toEqual([[5, 86.603, 10], [-2, 25]])
    // נדחף למעלה במהירות 10: מאט ב־5 + 1.732, ואחרי העצירה חוזר בתאוצה 3.268
    expect(run(begin('slope', { v0: -10 }), [step(['a', 'dt'], ['stop']), step(['a'], ['time', 1])])).toEqual([[6.732, 1.485], [3.268]])
    expect(run(begin('slope', { mus: 0.7 }), [step(['a', 'f'])])).toEqual([[0, 50]])
    expect(run(begin('slope'), [step(['hold', 'pull'])])).toEqual([[24.019, 67.321]])
  })
  it('מעלית', () => {
    expect(run(begin('lift'), [step(['N'], ['time', 3]), change('steady', {}, ['N'], ['time', 2]), change('brake', { a: 3 }, ['N', 'dt'], ['stop'])])).toEqual([[840], [700], [490, 2]])
    expect(run(begin('lift', { v0: 5, a: 0 }), [change('cut', {}, ['N', 'a'], ['time', 2])])).toEqual([[0, -10]])
    expect(run(begin('lift', { a: -12 }), [step(['N'])])[0]).toMatch(/מתנתק/)
  })
  it('שני גופים בחוט, והחוט נקרע', () => {
    // a = (50−20)/10 = 3, T = 4·3+8 = 20. אחרי הקריעה a₁ = (50−12)/6, והאחורי נעצר אחרי 3 שניות
    expect(run(begin('rope'), [step(['a', 'T', 'v'], ['time', 2]), change('cut', {}, ['a', '2a', '2dx', '2v'], ['time', 5])])).toEqual([[3, 20, 6], [6.333, -2, 9, 0]])
    expect(run(begin('rope'), [step(['T'], ['time', 2]), change('cut', {}, ['T'], ['time', 1])])[1]).toMatch(/לא מתוח/)
  })
  it('גלגלת: עד הרצפה, ואחר כך הגוף על השולחן ממשיך לבד', () => {
    expect(run(begin('pulley', { mus: 0, mu: 0 }), [step(['a', 'T', 'dt', 'v'], ['floor']), step(['a', 'dx', '2x'], ['time', 1])])).toEqual([[4, 24, 1, 4], [0, 4, 0]])
    expect(run(begin('pulley', { mus: 0.5, mu: 0.4 }), [step(['a', 'T'], ['floor']), step(['a', 'dx'], ['stop'])])).toEqual([[1.6, 33.6], [-4, 0.8]])
    expect(run(begin('pulley', { m2: 1 }), [step(['a', 'T', 'f'])])).toEqual([[0, 10, 10]])
    // על מישור 30° בלי חיכוך: a = (40 − 30)/10
    expect(run(begin('pulley', { angle: 30, mus: 0, mu: 0 }), [step(['a', 'T'])])).toEqual([[1, 36]])
  })
  it('אטווד: הכבד נוחת והקל ממשיך לעלות', () => {
    // a = 2, אחרי 2 מטר v = √8, והקל עולה עוד 0.4
    expect(run(begin('atwood'), [step(['1a', 'T', '1v'], ['floor']), step(['2x'], ['peak'])])).toEqual([[2, 48, 2.828], [2.4]])
    expect(startProblem(begin('atwood', { h1: 0 }))).toMatch(/כבר על הרצפה/)
  })
  it('גוף על גוף: יחד, מחליקים ונופל', () => {
    expect(run(begin('stack', { F: 20 }), [step(['1a', '2a', 'f', 'Fmax'])])).toEqual([[2, 2, 4, 30]])
    expect(run(begin('stack', { L: 2.5 }), [step(['1a', '2a', 'dt'], ['fall']), step(['2a'], ['time', 1])])).toEqual([[2, 7, 1], [7.5]])
    // הכוח על העליון: החיכוך המרבי 6 מאיץ את התחתון ב־0.75
    expect(run(begin('stack', { onTop: 1, F: 6 }), [step(['Fmax', '1a'])])).toEqual([[7.5, 0.6]])
    // קרש נע וארגז מונח עליו: 5 מול 0, חיכוך 2 מאיץ ו־0.5 מאט
    expect(run(begin('stack', { F: 0, v2: 5 }), [step(['dt', '1v', '2v', 'slid'], ['even'])])).toEqual([[2, 4, 4, 5]])
  })
  it('וקטורים, כוח שקול ויחידות', () => {
    expect(run(begin('vectors'), [step(['R', 'dir', '2x']), change('set3', { r3: 50, d3: 180 }, ['Rx', 'Ry', 'dir'])])).toEqual([[50, 53.13, 0], [-20, 40, 116.565]])
    expect(run(begin('net', { m: 5 }), [step(['R', 'a', 'eqDir']), change('scale', { k: 2 }, ['R'])])).toEqual([[50, 10, 233.13], [100]])
    expect(run(begin('units'), [step(['v', 'vh', 'd-m', 'T-min'])])).toEqual([[25, 90, 90000, 60]])
  })
  it('מה אם: נתון אחר, פי כמה, ואיזה נתון ייתן תוצאה', () => {
    const two = [step(['a'], ['time', 10]), change('surface', { mus: 0.25, mu: 0.15 }, ['a'], ['time', 5])]
    const w = (how: 'set' | 'times' | 'find', key: string, value: number, ask: string): Step => ({ type: 'whatif', asks: [], mode: 'type', whatif: { how, key, value, ask } })
    // המסה שתחזיר את התאוצה ל־2: 40 / 3.5
    expect(run(begin('force'), [...two, w('find', 'm', 2, 'a'), w('find', 'F', 2, 'a'), w('set', 'm', 20, 'a'), w('times', 'F', 2, 'a')])).toEqual([[2], [2.5], [11.429], [35], [0.5], [2.6]])
    // מי שיוצא ממנוחה: פי 2 בתאוצה נותן פי 2 במהירות ובהעתק
    expect(run(begin('line'), [step(['v'], ['time', 5]), w('times', 'a', 2, 'v'), w('times', 'a', 2, 'dx')])).toEqual([[10], [2], [2]])
    expect(run(begin('force'), [step(['a'], ['time', 5]), w('find', 'm', 100, 'a')])[1]).toEqual([0.392])
    expect(run(begin('force'), [step(['a'], ['time', 5]), w('find', 'm', -7, 'a')])[1]).toMatch(/אין ערך/)
    expect(run(begin('force'), [step(['a'], ['time', 5]), w('find', 'm', 2, 'a')])[1]).toMatch(/כבר התוצאה/)
    expect(run(begin('force'), [w('find', 'm', 2, 'a')])[0]).toMatch(/סעיף שלפניו/)
  })
  it('הנוסח מתאים למין הגוף', () => {
    const truck: Name = { text: 'משאית', gender: 'f' }
    const s = begin('line', {}, { names: [truck] })
    const steps = [step(['v'], ['time', 5]), change('brake', { a: 1 }, ['x'], ['stop'])]
    const [one, two] = solve(s, steps, 10)
    expect(leadText(s, steps[0]!, one!, 0)).toBe('המשאית נעה במשך 5 s.')
    expect(leadText(s, steps[1]!, two!, 1)).toBe('לאחר מכן המשאית מתחילה להאט בתאוטה קבועה של 1 m/s², עד לעצירה.')
    expect(givensOf(s, 10)[1]).toBe('המשאית מתחילה לנוע ממנוחה בתאוצה קבועה של 2 m/s².')
    expect(recapText(s, two!.before)).toBe('ידוע כי לאחר 5 s מתחילת התנועה המשאית נמצאת במיקום x = 25 m, ומהירותה 10 m/s.')
  })
})

describe('כל הנושאים, כל השינויים וכל השאלות', () => {
  for (const topic of TOPICS)
    it(topic.id, () => {
      const start = begin(topic.id, topic.id === 'net' ? { m: 5 } : topic.id === 'stack' ? { L: 3 } : {})
      expect(startProblem(start)).toBeNull()
      const end: [string, number] | undefined = topic.ends.length ? ['time', 0.4] : undefined
      const asks = [...topic.asks.map((a) => a.id), ...(topic.ends.length ? listable(topic).map((a) => `list:${a.id}`) : [])]
      const texts: string[] = [...givensOf(start, 10), topic.name, topic.about]
      const check = (steps: Step[]) =>
        solve(start, steps, 10).forEach((s, i) => {
          texts.push(s.problem ?? '', leadText(start, steps[i]!, s, i))
          if (!s.problem && s.before) texts.push(recapText(start, s.after))
          for (const a of s.answers) {
            expect(Number.isFinite(a.value), `${topic.id} ${a.key}`).toBe(true)
            expect(a.how.length).toBeGreaterThan(0)
            // ״בקטע זה״ לא אומר לתלמיד על איזה חלק שואלים
            expect(`${a.ask} ${a.label}`).not.toMatch(/קטע|[‹›]| {2}/)
            texts.push(a.ask, a.label, a.unit, ...a.how.flatMap((l) => [l.text, l.math ?? '']))
          }
        })
      for (const ask of asks) {
        const before = step([ask], end, { times: [0.1, 0.4] })
        check([before])
        for (const c of topic.changes) check([before, change(c.id, Object.fromEntries(c.fields.map((x) => [x.key, x.start])), [ask], end, { times: [0.1, 0.2] })])
      }
      for (const e of topic.ends) check([step(topic.ends.length ? ['dt'] : [], [e.id, e.start]), step(['dt'], ['time', 0.2])])
      const first = solve(start, [step([], end)], 10)[0]!
      for (const { key } of whatIfKeys(topic, first.before))
        for (const how of ['set', 'times', 'find'] as const) for (const ask of topic.asks) check([step([], end), { type: 'whatif', asks: [], mode: 'type', whatif: { how, key, value: 2, ask: ask.id } }])
      for (const text of texts) expect(text).not.toMatch(/undefined|NaN|\[object|Infinity|e[−-]\d|null/)
    })
})

describe('שאלה חדשה על גרף', () => {
  it.each(['graph', 'graphx', 'grapha', 'graphF'])('%s: הדוגמה תקינה, והקטע נגמר בנקודה הבאה', (id) => {
    const start = newStart(id)
    expect(startProblem(start)).toBeNull()
    const blank = newStep(topicOf(id)!, 'ask')
    expect(graphStep(blank, start, 0).end).toEqual({ id: 'atTime', value: 5 })
    expect(graphStep(blank, start, 5).end).toEqual({ id: 'atTime', value: 10 })
  })
})

describe('ניסוח', () => {
  const lead = (start: Start, steps: Step[]) => {
    const done = solve(start, steps, 10)
    return steps.map((one, i) => leadText(start, one, done[i]!, i))
  }
  it('חוט שנקרע וכוח שמתחיל לפעול: התנועה במשפט משלה', () => {
    expect(lead(begin('rope'), [step(['a'], ['time', 2]), change('cut', {}, ['a'], ['time', 4])])[1]).toMatch(/^לאחר מכן החוט נקרע, ו.* במשך 4 s\.$/)
  })
  it('גוף שהיה במנוחה מתחיל לנוע, ולא ממשיך', () => {
    const rest = begin('force', { F: 5, mus: 0.5, mu: 0.3, v0: 0 })
    const text = lead(rest, [step(['a'], ['time', 2]), change('F', { F: 500 }, ['a'], ['time', 4])])
    expect(text[0]).toMatch(/במנוחה/)
    expect(text[1]).toMatch(/מתחיל לנוע במשך 4 s/)
  })
  const asked = (start: Start, steps: Step[]) => solve(start, steps, 10).map((s) => s.answers.map((a) => a.ask))
  const sled = begin('force', { m: 40, F: 100, mus: 0, mu: 0 }, { names: [{ text: 'מזחלת', gender: 'f' }] })
  const push = [step([], ['time', 5]), change('F', { F: 0 }, [], ['time', 5]), change('B', { B: 25 }, ['dx', 'a', 'path'], ['stop'])]
  it('השאלה אומרת מאיזה רגע ועד איזה רגע', () => {
    expect(solve(sled, push, 10)[2]!.answers.map((a) => a.value)).toEqual([125, -0.625, 218.75])
    expect(asked(sled, push)[2]).toEqual(['מהו העתק המזחלת מרגע שהחל לפעול הכוח הנגדי ועד לעצירה?', 'מהי תאוצת המזחלת לאחר שהחל לפעול הכוח הנגדי?', 'איזו דרך עברה המזחלת מתחילת התנועה ועד לעצירה?'])
    expect(lead(sled, push)[1]).toBe('לאחר מכן הכוח מפסיק לפעול, והמזחלת ממשיכה לנוע במשך 5 s.')
    expect(asked(begin('meet'), [step(['dt', '1x'], ['meet'])])[0]).toEqual(['כמה זמן חלף מתחילת התנועה ועד למפגש?', 'מהו מיקום הרכב ברגע המפגש?'])
  })
  it('קטע שממשיך בלי שינוי נמדד מאותו רגע, ואותו אירוע בפעם השנייה נקרא אחרת', () => {
    const brake = change('brake', { a: 2 }, ['dx'], ['stop'])
    expect(asked(begin('line'), [step(['v'], ['time', 5]), step(['v', 'dx'], ['time', 3]), brake, change('accel', { a: 1 }, ['v'], ['time', 4]), step(['v', 'dx'], ['time', 2]), brake])).toEqual([
      ['מהי מהירות הרכב לאחר 5 s מתחילת התנועה?'],
      ['מהי מהירות הרכב לאחר 8 s מתחילת התנועה?', 'מהו העתק הרכב בין 5 s ל־8 s מתחילת התנועה?'],
      ['מהו העתק הרכב מרגע שהחל להאט ועד לעצירה?'],
      ['מהי מהירות הרכב לאחר 4 s מרגע שהחל להאיץ?'],
      ['מהי מהירות הרכב לאחר 6 s מרגע שהחל להאיץ?', 'מהו העתק הרכב בין 4 s ל־6 s מרגע שהחל להאיץ?'],
      ['מהו העתק הרכב מרגע שהחל להאט בפעם השנייה ועד לעצירה בפעם השנייה?'],
    ])
  })
  it('g נכתב רק כשהתשובות תלויות בו', () => {
    const shown = (start: Start, steps: Step[]) => givensOf(start, 10, steps).some((text) => text.startsWith('g ='))
    expect(shown(sled, push)).toBe(false)
    expect(shown(sled, [...push, step(['N'])])).toBe(true)
    // g קובע אם הגוף זז, גם כשהתשובה עצמה היא 0
    expect(shown(begin('force', { F: 25 }), [step(['a'])])).toBe(true)
    expect(shown(begin('vertical'), [step(['v'], ['time', 1])])).toBe(true)
    expect(shown(sled, [{ ...push[0]!, words: { text: 'מה נכון?', options: ['א', 'ב'], right: 0 } }])).toBe(true)
  })
  it('״ידוע כי״ בגרפים: רק מה שרואים בגרף', () => {
    const at = (id: string, vector: boolean) => {
      const s = { ...begin(id), view: { vector } }
      return recapText(s, solve(s, [step([], ['time', 5])], 10)[0]!.after)
    }
    expect(at('graphx', true)).toMatch(/במיקום x = 10 m\.$/)
    expect(at('graphx', false)).toMatch(/דרך של 10 m/)
    expect(at('graph', false)).toMatch(/גודל המהירות של הרכב הוא 10 m\/s/)
    expect(at('graphF', true)).toBe('')
  })
})
