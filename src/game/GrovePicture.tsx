import { GOALS } from '../../content/grove'
import './grove.css'

/** מאחור לקדימה: זיקוקים וספינת אוויר בשמיים, אחר כך מה שרחוק במטע, ובסוף מה שקרוב (art/render_grove.py) */
const BACK_TO_FRONT = [12, 10, 11, 9, 8, 7, 3, 6, 4, 5, 2, 1]

/** ציור המטע: הקרקע, וכל מה שכבר צמח. next: היעד הבא מופיע כצללית */
export function GrovePicture({ done, next }: { done: number; next?: boolean }) {
  return (
    <div className={done + (next ? 1 : 0) < 9 ? 'grove-picture low' : 'grove-picture'} role="img" aria-label={done ? `במטע: ${GOALS.slice(0, done).map((g) => g.grows).join(', ')}` : 'המטע עוד ריק'}>
      <img src="grove/base.webp" alt="" />
      {BACK_TO_FRONT.filter((n) => n <= done || (next && n === done + 1)).map((n) => (
        <img key={n} src={`grove/${n}.webp`} alt="" className={n > done ? 'waiting' : undefined} />
      ))}
    </div>
  )
}
