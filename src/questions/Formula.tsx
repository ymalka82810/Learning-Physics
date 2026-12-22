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
        <span key={i} className="formula" style={{ gap: 0 }}>
          √
          <span className="formula root">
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
