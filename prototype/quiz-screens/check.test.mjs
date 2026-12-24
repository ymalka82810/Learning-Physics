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
