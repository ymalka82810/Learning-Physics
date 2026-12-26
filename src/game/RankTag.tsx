import { frameOf, LAST_NAMED, tierOf, titleOf } from './awards'
import './rank-tag.css'

/**
 * תגית הדרגה: הצורה לפי השם, החומר לפי הרמה, והשם חרוט עליה. friction מוסיף את מקדמי החיכוך של החומר,
 * ומתאים רק לתגית גדולה. הציורים ב־public/ranks, ונבנים ב־art/render_tags.py
 */
export function RankTag({ level, friction }: { level: number; friction?: boolean }) {
  const file = `${frameOf(level)}-${tierOf(level)}${friction ? '-mu' : ''}`
  return (
    <span className="rank-tag">
      <img src={`${import.meta.env.BASE_URL}ranks/${file}.webp`} alt={titleOf(level)} />
      {/* לאגדה יש מספר, והוא לא חרוט */}
      {level > LAST_NAMED && <span aria-hidden="true">{level - LAST_NAMED}</span>}
    </span>
  )
}
