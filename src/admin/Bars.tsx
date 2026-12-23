import { useState } from 'react'

export interface Bar {
  id: string
  /** מתחת לעמודה. ריק כשאין מקום לכולם */
  label: string
  value: number
  /** מה שכתוב מתחת לתרשים כשהעמודה נבחרת */
  detail: string
}

/** עמודות של מידה אחת. לחיצה על עמודה, או מעבר עליה בעכבר, מציגה את הפירוט שלה. */
export function Bars({ label, bars }: { label: string; bars: Bar[] }) {
  const top = Math.max(...bars.map((b) => b.value), 1)
  const [chosen, setChosen] = useState(() => bars.findLast((b) => b.value > 0)?.id)
  const picked = bars.find((b) => b.id === chosen)
  return (
    <figure className="bars">
      <div role="group" aria-label={label}>
        {bars.map((b) => (
          <button key={b.id} type="button" aria-pressed={b.id === chosen} aria-label={b.detail} onClick={() => setChosen(b.id)} onPointerEnter={(e) => e.pointerType === 'mouse' && setChosen(b.id)}>
            <i style={{ height: b.value > 0 ? `max(4px, ${(b.value / top) * 100}%)` : 0 }} />
            <small>{b.label}</small>
          </button>
        ))}
      </div>
      <figcaption>{picked?.detail ?? 'לוחצים על עמודה כדי לראות פירוט.'}</figcaption>
    </figure>
  )
}
