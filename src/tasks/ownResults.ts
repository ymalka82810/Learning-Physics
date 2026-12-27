import { isQuantity, type Found } from '../calculator/found'
import type { Answers } from './marking'
import { headOf } from './parts'
import { LETTERS } from './chain/say'
import { slotsOf } from './slots'
import type { Item } from './tasks'

/** למחשבון: מה שהתלמיד עצמו ענה בסעיפים הקודמים. אף פעם לא התשובה הנכונה */
export function ownResults(items: Item[], at: number, answers: Answers): Found[] {
  const head = headOf(items, at)
  return items.slice(head, at).flatMap((_, k) =>
    slotsOf(items, head + k).flatMap((slot) => {
      const value = answers[slot.id]
      if (value === undefined || slot.marks || !isQuantity(slot.choices)) return []
      return [{ letter: LETTERS[k]!, name: slot.label, value, unit: slot.unit }]
    }),
  )
}
