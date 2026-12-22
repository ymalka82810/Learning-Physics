import { formatNumber as f } from '../src/questions/engine'
import type { Mistake, Numbers } from '../src/questions/types'
import type { Part } from '../src/story/mission'

/**
 * סעיף בשלב. how ו־math הם הפתרון, got ו־sym הם מה שמוצג אחר כך ב״מה כבר מצאנו״,
 * ו־sign היא היחידה בכתיב של נוסחה.
 */
export function part<N extends Numbers>(o: {
  weight: number
  ask: (n: N) => string
  unit: string
  sign: string
  answer: (n: N) => number
  hint: string
  how: string
  math: (n: N) => string
  got: string
  sym: string
  mistakes?: (n: N) => Mistake[]
}): Part<N> {
  const result = (n: N) => `${o.sym} = ${f(o.answer(n))} ${o.sign}`
  return {
    weight: o.weight,
    ask: o.ask,
    unit: o.unit,
    answer: o.answer,
    hint: () => o.hint,
    solution: (n) => [{ text: o.how, math: `${o.math(n)} = ${f(o.answer(n))} ${o.sign}` }],
    found: (n) => ({ text: o.got, math: result(n) }),
    mistakes: o.mistakes,
  }
}
