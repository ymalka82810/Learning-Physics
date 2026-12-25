import { Say } from './chain/ui'
import type { Insights, QuestionInsight } from './makeInsights'

/** בראש הדוח של המורה: ממוצע, פיזור הציונים, על מה לחזור ולמי לעזור */
export function Overview({ found, total, numberOf }: { found: Insights; total: number; numberOf: (at: number) => string }) {
  if (found.graded === 0 && found.questions.every((q) => q.answered === 0)) return null
  const most = Math.max(1, ...found.bands.map((b) => b.count))
  return (
    <section className="card insights">
      <h2>תמונת מצב</h2>
      <dl>
        <div>
          <dt>ממוצע</dt>
          <dd>{found.average ?? '–'}</dd>
        </div>
        <div>
          <dt>חציון</dt>
          <dd>{found.median ?? '–'}</dd>
        </div>
        <div>
          <dt>עם ציון</dt>
          <dd>
            <bdi>
              {found.graded}/{total}
            </bdi>
          </dd>
        </div>
      </dl>
      {found.graded > 0 && (
        <ul className="bands">
          {found.bands.map((band) => (
            <li key={band.from}>
              <span>{band.name}</span>
              <span className="meter">
                <i style={{ width: `${(band.count / most) * 100}%` }} />
              </span>
              <span>{band.count}</span>
            </li>
          ))}
        </ul>
      )}
      {found.hard.length > 0 && (
        <p>
          <strong>כדאי לפתור שוב בכיתה: </strong>
          {found.hard.map((q) => `שאלה ${numberOf(q.at)} (${q.success}% הצלחה)`).join(', ')}
        </p>
      )}
      {found.struggling.length > 0 && (
        <p>
          <strong>כדאי לעזור ל: </strong>
          {found.struggling.map((s) => `${s.name} (${s.grade})`).join(', ')}
        </p>
      )}
    </section>
  )
}

/** מתחת לשאלה: כמה הצליחו, ואילו טעויות חזרו */
export function QuestionStats({ found }: { found: QuestionInsight }) {
  if (found.success === null) return null
  return (
    <div className="question-stats">
      <div>
        <span className="meter">
          <i style={{ width: `${found.success}%` }} />
        </span>
        <small>
          {found.success}% הצלחה, {found.answered === 1 ? 'ענה אחד' : `ענו ${found.answered}`}
        </small>
      </div>
      {found.wrong.map((w) => (
        <small key={w.label} className="common">
          <Say own text={w.label} />. ענו כך: {w.names.join(', ')}
        </small>
      ))}
    </div>
  )
}
