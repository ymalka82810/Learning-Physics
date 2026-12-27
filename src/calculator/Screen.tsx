import type { MouseEvent } from 'react'
import { isWhole, type Box, type Row, type State } from './editor'
import { shownResult } from './line'

type Path = State['path']

interface Props {
  state: State
  onPlace: (path: Path, at: number) => void
}

const SHOWN: Record<string, string> = { '-': '−', 'asin(': 'sin⁻¹(', 'acos(': 'cos⁻¹(', 'atan(': 'tan⁻¹(' }
const same = (a: Path, b: Path) => a.length === b.length && a.every((step, i) => step.item === b[i]!.item && step.row === b[i]!.row)

/** ‏−1 קטן מעל השורה. הסימנים המוכנים ⁻¹ נראים בגופן הזה כמו גרש */
export function Label({ text }: { text: string }) {
  const [before, after] = text.split('⁻¹')
  if (after === undefined) return <>{text}</>
  return (
    <>
      {before}
      <sup className="calc-inverse">−1</sup>
      {after}
    </>
  )
}

/** המסך: התרגיל כמו שכותבים אותו במחברת, עם הסמן. נגיעה מזיזה את הסמן */
export function Screen({ state, onPlace }: Props) {
  return <Line row={state.row} path={[]} state={state} onPlace={onPlace} />
}

function Line({ row, path, state, onPlace }: Props & { row: Row; path: Path }) {
  const here = same(path, state.path)
  const caret = <i className="calc-caret" />
  const tap = (i: number) => (e: MouseEvent<HTMLElement>) => {
    e.stopPropagation()
    const { left, width } = e.currentTarget.getBoundingClientRect()
    onPlace(path, e.clientX < left + width / 2 ? i : i + 1)
  }
  return (
    <span
      className="calc-row"
      data-empty={(path.length > 0 && row.length === 0) || undefined}
      onClick={(e) => {
        e.stopPropagation()
        onPlace(path, row.length)
      }}
    >
      {row.map((item, i) => (
        <span key={i} className="calc-item">
          {here && state.at === i && caret}
          <span onClick={tap(i)}>{typeof item !== 'string' ? (
              <Shape box={item} path={path} index={i} state={state} onPlace={onPlace} />
            ) : isWhole(item) ? (
              <span className="calc-whole">{shownResult(Number(item.slice(1)))}</span>
            ) : (
              <Label text={SHOWN[item] ?? item} />
            )}</span>
        </span>
      ))}
      {here && state.at === row.length && caret}
    </span>
  )
}

function Shape({ box, path, index, state, onPlace }: Props & { box: Box; path: Path; index: number }) {
  const line = (n: number) => <Line row={box.rows[n]!} path={[...path, { item: index, row: n }]} state={state} onPlace={onPlace} />
  if (box.kind === 'frac')
    return (
      <span className="calc-frac">
        <span>{line(0)}</span>
        <span>{line(1)}</span>
      </span>
    )
  if (box.kind === 'pow') return <sup className="calc-pow">{line(0)}</sup>
  return (
    <span className="calc-root">
      {box.kind === 'cbrt' && <small>3</small>}
      <svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 12.5 2.4 11 5.4 20 10 0" />
      </svg>
      <span>{line(0)}</span>
    </span>
  )
}
