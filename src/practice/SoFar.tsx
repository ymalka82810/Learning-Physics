import { Formula, TextWithUnits } from '../questions/Formula'
import { FoldArrow } from '../shared/FoldArrow'
import { Say } from '../tasks/chain/ui'
import type { Past } from './past'

/** ״מה היה עד עכשיו״: כל הסעיפים הקודמים, עם מה שקרה בהם ומה שיצא */
export function SoFar({ past }: { past: Past[] }) {
  if (!past.length) return null
  return (
    <details className="chapter-fold so-far" open>
      <summary className="row">
        <strong>מה היה עד עכשיו</strong>
        <small>לחיצה פותחת וסוגרת</small>
        <FoldArrow />
      </summary>
      <ul className="extras found">
        {past.map((section) => (
          <li key={section.at}>
            <strong className="so-line">סעיף {section.letter}</strong>
            {section.lines.map((line) => (
              <span key={line} className="so-line">
                {section.chain ? <Say text={line} /> : <TextWithUnits text={line} />}
              </span>
            ))}
            {section.results.map((result) => (
              <span key={result.at} className="so-line">
                {section.chain ? <Say text={result.text} /> : <TextWithUnits text={result.text} />}{' '}
                {result.math && (
                  <span className="math" dir="ltr">
                    <Formula math={result.math} />
                  </span>
                )}
              </span>
            ))}
          </li>
        ))}
      </ul>
    </details>
  )
}
