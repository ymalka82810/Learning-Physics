import type { CSSProperties, ReactNode } from 'react'
import './morph.css'

/** כמה זמן הצבע החדש משתלט על הישן, במילישניות */
export const MORPH_MS = 1500

/**
 * שדרוג: החפץ הישן עומד, והחדש עולה עליו מלמטה בגלים עם רטט, כמו מדליה שהופכת מארד לכסף.
 * run מפעיל את ההחלפה (אחרי delay מילישניות). שני הציורים יושבים בדיוק זה על זה.
 */
export const Morph = ({ from, to, run, delay = 0 }: { from: ReactNode; to: ReactNode; run: boolean; delay?: number }) => (
  <span className="morph" data-run={run || undefined} style={{ '--morph': `${MORPH_MS}ms`, '--wait': `${delay}ms` } as CSSProperties}>
    <span className="morph-from">{from}</span>
    <span className="morph-to">{to}</span>
    <i aria-hidden="true" />
  </span>
)
