import './formula.css'
import { parseFormula, type Part } from './formulaParts'

export function Formula({ math }: { math: string }) {
  return (
    <span className="formula" role="math" aria-label={math}>
      <Parts parts={parseFormula(math)} />
    </span>
  )
}

function Parts({ parts }: { parts: Part[] }) {
  return parts.map((part, i) => {
    if (part.kind === 'text') return <span key={i}>{part.text}</span>
    if (part.kind === 'root')
      return (
        <span key={i} className="root">
          {/* הסימן נמתח לגובה התוכן, והקצה שלו נוגע בקו שמעל */}
          <svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 12.5 2.4 11 5.4 20 10 0" />
          </svg>
          <span className="formula">
            <Parts parts={part.inside} />
          </span>
        </span>
      )
    return (
      <span key={i} className="fraction">
        <span>
          <span className="formula">
            <Parts parts={part.top} />
          </span>
        </span>
        <span className="formula">
          <Parts parts={part.bottom} />
        </span>
      </span>
    )
  })
}
