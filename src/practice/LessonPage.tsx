import { useState } from 'react'
import { formatNumber as f } from '../questions/engine'
import { Formula, TextWithUnits } from '../questions/Formula'
import type { Explorer, Subtopic } from '../questions/types'
import { written } from '../shared/notation'
import { BackToStory } from '../story/BackToStory'

/** ההסבר של תת נושא: הרעיון, הנוסחה, משחק עם המספרים ומה קורה כשמשנים. */
export function Lesson({ subtopic }: { subtopic: Subtopic }) {
  const { lesson } = subtopic
  const first = subtopic.templates[0]
  return (
    <article>
      {lesson.idea.map((text) => (
        <p key={text}>{text}</p>
      ))}
      <Formulas subtopic={subtopic} />
      <p>
        <a className="button small" href="#/me/notation">
          אצלכם מסמנים אחרת? אפשר לשנות
        </a>
      </p>
      <h2>נסו בעצמכם</h2>
      <Explore explore={lesson.explore} />
      <h2>מה קורה כשמשנים?</h2>
      <ul className="list">
        {lesson.changes.map((c) => (
          <li key={c.change} className="topic">
            <strong>{c.change}</strong>
            <br />
            {c.result}
          </li>
        ))}
      </ul>
      {first && (
        <div className="actions">
          <a className="button primary" href={`#/practice/${subtopic.id}/${first.difficulty}`}>
            הבנתי, לשאלות
          </a>
          <BackToStory subtopicId={subtopic.id} />
        </div>
      )}
    </article>
  )
}

export function Formulas({ subtopic }: { subtopic: Subtopic }) {
  const { formulas, symbols } = subtopic.lesson
  return (
    <div className="card">
      {formulas.map((formula) => (
        <div key={formula.math}>
          <p className="formula-big">
            <Formula math={formula.math} />
          </p>
          <p style={{ textAlign: 'center' }}>{formula.text}</p>
        </div>
      ))}
      <p className="muted">
        {symbols.map((s) => (
          <span key={s.sign} style={{ display: 'block' }}>
            <b dir="ltr">{written(s.sign)}</b>: {s.meaning}
            {s.unit && <TextWithUnits text={`, ב${s.unit}`} />}
          </span>
        ))}
      </p>
    </div>
  )
}

/** "פי 2 יותר" או "פי 2 פחות", כדי שיהיה קל לראות את הקשר בין השינוי לתוצאה */
function times(from: number, to: number) {
  if (from <= 0 || to <= 0) return ''
  return to >= from ? `, פי ${f(to / from)} יותר` : `, פי ${f(from / to)} פחות`
}

function Explore({ explore }: { explore: Explorer }) {
  const keys = Object.keys(explore.inputs)
  const start = Object.fromEntries(keys.map((key) => [key, explore.inputs[key]!.start]))
  const [numbers, setNumbers] = useState(start)
  const { result } = explore
  const before = result.value(start)
  const now = result.value(numbers)
  const changed = keys.filter((key) => numbers[key] !== start[key])

  return (
    <div className="card">
      {keys.map((key) => {
        const input = explore.inputs[key]!
        return (
          <label key={key}>
            <span>
              {input.name}: <strong>{f(numbers[key]!)}</strong> {input.unit}
            </span>
            <input
              type="range"
              dir="ltr"
              min={input.min}
              max={input.max}
              step={input.step}
              value={numbers[key]}
              onChange={(e) => setNumbers({ ...numbers, [key]: Number(e.target.value) })}
            />
          </label>
        )
      })}
      <p className="formula-big">
        <Formula math={explore.math(numbers)} />
      </p>
      <p style={{ textAlign: 'center' }}>
        {result.name}:{' '}
        <strong>
          {f(now)} {result.unit}
        </strong>
      </p>
      <div className="feedback hint" aria-live="polite">
        {changed.length === 0 && 'הזיזו מספר אחד, וכאן תראו איך הוא השפיע.'}
        {changed.map((key) => (
          <div key={key}>
            {explore.inputs[key]!.name}: מ־{f(start[key]!)} ל־{f(numbers[key]!)}
            {times(start[key]!, numbers[key]!)}.
          </div>
        ))}
        {changed.length > 0 && (
          <strong>
            {result.name}: {before === now ? 'לא השתנה כלום.' : `מ־${f(before)} ל־${f(now)}${times(before, now)}.`}
          </strong>
        )}
      </div>
      {changed.length > 0 && (
        <button className="button small" onClick={() => setNumbers(start)}>
          חזרה להתחלה
        </button>
      )}
    </div>
  )
}
