import { formatNumber as f, groupDigits } from '../src/questions/engine'
import type { Mistake, Numbers } from '../src/questions/types'
import type { Part } from '../src/story/mission'

/**
 * סעיף בשלב. how ו־math הם הפתרון. got ו־sym מוצגים ב״מה כבר מצאנו״ רק בסעיפים שכתבו את ה־sym הזה ב־uses,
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
  /** צעדי חישוב שקודמים לשורת הפתרון, כשיש בה מספר שלא נתון ולא נמצא קודם */
  lead?: (n: N) => { text: string; math: string }[]
  got: string
  sym: string
  /** רק כשלשני סעיפים אותו sym */
  id?: string
  uses?: string[]
  mistakes?: (n: N) => Mistake[]
  scene?: Part<N>['scene']
}): Part<N> {
  const result = (n: N) => `${o.sym} = ${f(o.answer(n))} ${o.sign}`
  return {
    id: o.id ?? o.sym,
    uses: o.uses,
    weight: o.weight,
    ask: o.ask,
    unit: o.unit,
    answer: o.answer,
    hint: () => o.hint,
    solution: (n) => {
      const math = o.math(n)
      const value = f(o.answer(n))
      // כשהנוסחה כבר נגמרת בתשובה, לא כותבים אותה פעמיים
      return [...(o.lead?.(n) ?? []), { text: o.how, math: groupDigits(math).endsWith(`= ${value}`) ? `${math} ${o.sign}` : `${math} = ${value} ${o.sign}` }]
    },
    found: (n) => ({ text: o.got, math: result(n) }),
    mistakes: o.mistakes,
    scene: o.scene,
  }
}
