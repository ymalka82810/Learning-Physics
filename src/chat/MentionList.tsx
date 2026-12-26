import { usePlayers } from '../game/card'
import { candidates, matching, type Candidate } from './mentions'

interface Props {
  classId: string
  me: string
  asTeacher: boolean
  query: string
  onPick: (who: Candidate) => void
  /** מה שמוצג עכשיו, כדי ש־Enter יבחר את הראשון */
  onShown: (shown: Candidate[]) => void
}

/** הרשימה שנפתחת מעל שורת הכתיבה אחרי @. נטענת רק אז, כדי לא לקרוא את כל הכיתה בכל כניסה לצ'אט */
export function MentionList({ classId, me, asTeacher, query, onPick, onShown }: Props) {
  const { players } = usePlayers(classId)
  const shown = matching(candidates(players ?? [], me, asTeacher), query)
  onShown(shown)
  if (shown.length === 0) return null
  return (
    <ul className="mentions" aria-label="את מי לתייג">
      {shown.map((who) => (
        <li key={who.id}>
          {/* בלי זה הלחיצה לוקחת את המקום משדה הכתיבה, והמקלדת נסגרת */}
          <button type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => onPick(who)}>
            <b aria-hidden="true">@</b>
            <span dir="auto">{who.name}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
