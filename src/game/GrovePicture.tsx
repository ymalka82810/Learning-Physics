import type { CSSProperties } from 'react'
import { GOALS } from '../../content/grove'
import './grove.css'

/** מאחור לקדימה: זיקוקים וספינת אוויר בשמיים, אחר כך מה שרחוק במטע, ובסוף מה שקרוב (art/render_grove.py) */
const BACK_TO_FRONT = [12, 10, 11, 9, 8, 7, 3, 6, 4, 5, 2, 1]

/** הנקודה שממנה כל תוספת צומחת, באחוזים מהציור: בדרך כלל הבסיס שלה. לפי public/grove */
const ROOT: Record<number, [x: number, y: number]> = {
  1: [50, 85], 2: [50, 90], 3: [50, 68], 4: [27, 76], 5: [74, 79], 6: [19, 68],
  7: [81, 66], 8: [50, 71], 9: [22, 58], 10: [72, 13], 11: [56, 49], 12: [53, 14],
}

/** ציור המטע: הקרקע, וכל מה שכבר צמח. from: מה שמעליו צומח עכשיו, לפי הסדר */
export function GrovePicture({ done, from = done }: { done: number; from?: number }) {
  return (
    <div className={done < 9 ? 'grove-picture low' : 'grove-picture'} role="img" aria-label={done ? `במטע: ${GOALS.slice(0, done).map((g) => g.grows).join(', ')}` : 'המטע עוד ריק'}>
      <img src="grove/base.webp" alt="" />
      {BACK_TO_FRONT.filter((n) => n <= done).map((n) => (
        <img
          key={n}
          src={`grove/${n}.webp`}
          alt=""
          className={n > from ? 'growing' : undefined}
          style={n > from ? ({ '--order': n - from - 1, transformOrigin: `${ROOT[n]![0]}% ${ROOT[n]![1]}%` } as CSSProperties) : undefined}
        />
      ))}
    </div>
  )
}
