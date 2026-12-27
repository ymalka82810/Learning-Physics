import { calculate } from '../tasks/calc'
import { frozen, isNumber, linear, type Row } from './editor'

export interface Entry {
  row: Row
  value: number
}

const LIMIT = 20
/** התרגילים האחרונים, החדש ראשון. נשמרים עד שסוגרים את האתר, כמו Ans */
let entries: Entry[] = []

export const past = () => entries

/** previous: ‏Ans שהיה בזמן התרגיל */
export function remember(row: Row, previous: string) {
  if (isNumber(row)) return
  const kept = frozen(row, previous)
  const text = linear(kept, previous)
  const sum = calculate(text)
  if (!sum) return
  entries = [{ row: kept, value: sum.value }, ...entries.filter((e) => linear(e.row, previous) !== text)].slice(0, LIMIT)
}
