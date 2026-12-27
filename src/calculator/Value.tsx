import { asFraction } from './fraction'
import { shownResult } from './line'

/** מספר כמו שהמסך מציג אותו: עשרוני, או שבר אחרי S⇔D */
export function Value({ value, asParts }: { value: number; asParts: boolean }) {
  const found = asParts ? asFraction(value) : null
  if (!found) return <span>{shownResult(value)}</span>
  return (
    <>
      {found.top < 0 && <span>−</span>}
      <span className="calc-frac">
        <span>{Math.abs(found.top)}</span>
        <span>{found.bottom}</span>
      </span>
    </>
  )
}
