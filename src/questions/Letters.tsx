import { written } from '../shared/notation'
import { TextWithUnits } from './Formula'
import '../practice/practice.css'

/** ״מה זה מה״: כל אות שבנוסחאות של הפתרון */
export function Letters({ letters }: { letters: [string, string][] }) {
  if (!letters.length) return null
  return (
    <ul className="card explain-symbols">
      <li>
        <strong>מה זה מה</strong>
      </li>
      {letters.map(([sign, meaning]) => (
        <li key={sign}>
          <b dir="ltr">{written(sign)}</b>: <TextWithUnits text={meaning} />
        </li>
      ))}
    </ul>
  )
}
