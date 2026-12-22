import { MAX_STARS } from './story'

export function Stars({ count }: { count: number }) {
  return (
    <span className="stars">
      <span aria-hidden="true">
        {'★'.repeat(count)}
        <i>{'★'.repeat(MAX_STARS - count)}</i>
      </span>
      <span className="sr">
        {count} מתוך {MAX_STARS} כוכבים
      </span>
    </span>
  )
}
