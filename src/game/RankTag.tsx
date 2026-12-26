import type { CSSProperties } from 'react'
import { frameOf, LAST_NAMED, tierOf, titleOf } from './awards'
import './rank-tag.css'

/** השוליים השקופים בצד של כל צורה, באחוזים מרוחב הציור. לפיהם מצמידים תגית לקו של הטקסט שמעליה */
const SIDE_GAP = [13.1, 12.3, 10.6, 7.3, 12.3, 12.5]

/**
 * תגית הדרגה: הצורה לפי השם, החומר לפי הרמה, והשם חרוט עליה. friction מוסיף את מקדמי החיכוך של החומר,
 * ומתאים רק לתגית גדולה. הציורים ב־public/ranks, ונבנים ב־art/render_tags.py
 */
export function RankTag({ level, friction }: { level: number; friction?: boolean }) {
  const file = `${frameOf(level)}-${tierOf(level)}${friction ? '-mu' : ''}`
  return (
    <span className="rank-tag" style={{ '--side-gap': `${SIDE_GAP[frameOf(level)] ?? 0}%` } as CSSProperties}>
      <img src={`${import.meta.env.BASE_URL}ranks/${file}.webp`} alt={titleOf(level)} />
      {/* לאגדה יש מספר, והוא לא חרוט */}
      {level > LAST_NAMED && <span aria-hidden="true">{level - LAST_NAMED}</span>}
    </span>
  )
}
