import './formula.css'
import { said, written } from '../shared/notation'
import { groupDigits } from './engine'
import { parseFormula, splitUnits, type Part, type Unit } from './formulaParts'

/** מציג נוסחה בסימונים שהמורה קבע לכיתה. */
export function Formula({ math }: { math: string }) {
  const own = groupDigits(written(math))
  return (
    <span className="formula" role="math" aria-label={own}>
      <Parts parts={parseFormula(own)} />
    </span>
  )
}

function UnitFraction({ unit }: { unit: Unit }) {
  return (
    <span className="fraction unit">
      <span>{unit.top}</span>
      <span>{unit.bottom}</span>
    </span>
  )
}

/** משפט של האתר שיש בו יחידות או סימונים, כמו "מטר לשנייה (m/s)". */
export function TextWithUnits({ text }: { text: string }) {
  return splitUnits(said(text)).map((piece, i) =>
    typeof piece === 'string' ? (
      piece
    ) : (
      <span key={i} className="formula" role="math" aria-label={`${piece.top}/${piece.bottom}`}>
        <UnitFraction unit={piece} />
      </span>
    ),
  )
}

function Parts({ parts }: { parts: Part[] }) {
  return parts.map((part, i) => {
    if (part.kind === 'text') return <span key={i}>{part.text}</span>
    if (part.kind === 'unit') return <UnitFraction key={i} unit={part} />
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
