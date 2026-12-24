import assert from 'node:assert'
import { example, solve, diagnose } from './model.ts'
const q = example('motion')
const [a, b, c] = solve(q.start, q.sections, 10)
assert.deepEqual(a.answers.map((x) => x.value), [10, 25])
assert.deepEqual(b.answers.map((x) => x.value), [10, 75])
assert.deepEqual(c.answers.map((x) => x.value), [50])
const fq = example('forces')
const [d, e, h] = solve(fq.start, fq.sections, 10)
assert.deepEqual(d.answers.map((x) => x.value), [2, 20, 107])
assert.deepEqual(e.answers.map((x) => x.value), [2.5, 32.5])
assert.equal(h.answers[0].value, Number((40 / 3.5).toFixed(4)))
assert.equal(diagnose(q, 1, 'dt', 8, { '0:v': 8 }).points, 'carried')
console.log('ok')
import { questionText, givens } from './model.ts'
const truck = { ...q.start, body: 'משאית', gender: 'f' }
const [ta, tb] = solve(truck, q.sections, 10)
assert.match(questionText(truck, q.sections[0], ta), /^המשאית נעה במשך 5 s\. מהי מהירות המשאית בסוף הקטע\?/)
assert.match(questionText(truck, q.sections[1], tb), /^לאחר מכן המשאית מתחילה להאט בתאוטה קבועה של 1 m\/s², עד לעצירה\./)
assert.equal(givens(truck, 10)[1], 'המשאית מתחילה לנוע ממנוחה.')
console.log('gender ok')

// תנועה בכיוון השלילי: תאוצה באותו כיוון אינה תאוטה, ובלימה עוצרת
const back = { ...q.start, v0: -10, a: -2 }
assert.match(givens(back, 10)[2], /^התאוצה שלו קבועה: −2 /)
const brake = { ...q.sections[1], change: { kind: 'brake', a: 2 } }
assert.equal(solve({ ...back, a: 0 }, [brake], 10)[0].dt, 5)
console.log('direction ok')

// חיכוך סטטי וקינטי: מתחת לסף הגוף נשאר במנוחה, ומעליו החיכוך קינטי
const heavy = { ...fq.start, F: 25 }
const ask = { ...fq.sections[0], asks: ['a', 'friction'] }
const [stays] = solve(heavy, [ask], 10)
assert.deepEqual(stays.answers.map((x) => [x.label, x.value]), [['התאוצה בקטע', 0], ['כוח החיכוך הסטטי', 25]])
assert.match(questionText(heavy, ask, stays), /^הארגז נשאר במנוחה/)
const [moves] = solve(fq.start, [ask], 10)
assert.deepEqual(moves.answers.map((x) => [x.label, x.value]), [['התאוצה בקטע', 2], ['כוח החיכוך הקינטי', 20]])
assert.equal(givens(fq.start, 10).filter((t) => t.startsWith('מקדם החיכוך')).length, 2)
console.log('friction ok')

// משוב: שלבי החישוב מסתיימים בתשובה הנכונה, וטעות נגררת מזוכה
import { howTo, why } from './feedback.ts'
for (const quiz of [example('motion'), example('forces')])
  solve(quiz.start, quiz.sections, 10).forEach((s, i) =>
    s.answers.forEach((x) => assert.ok(howTo(quiz.start, quiz.sections[i], s, x, 10).at(-1).includes(String(Number(x.value.toFixed(2)))), x.key)),
  )
assert.equal(why(example('motion'), 1, 'dt', 8, { '0:v': 8 }).credit, true)
console.log('feedback ok')
