import { useSession } from '../account/session'
import { STAT_KEYS, type MyCard, type StatKey } from '../game/card'
import { gameState } from '../game/rules'
import { storyShown } from '../study/plan'
import { useStudyPlan } from '../study/useStudyPlan'

const STAT_NAMES: Record<StatKey, string> = {
  record: 'הצלחות וכישלונות',
  rate: 'אחוז הצלחות',
  streak: 'הרצף הארוך ביותר',
  items: 'סקינים',
}

export function StatsPage({ card }: { card: MyCard }) {
  const { profile } = useSession()
  const plan = useStudyPlan()
  const story = plan !== undefined && storyShown(plan)
  const game = gameState(profile.progress)
  const values: Record<StatKey, string> = {
    record: `הצלחות: ${game.wins}, כישלונות: ${game.losses}`,
    rate: game.rate === null ? 'עוד אין' : `${game.rate}%`,
    streak: String(game.streak),
    items: String(game.items.length),
  }
  return (
    <>
      <p className="muted">
        הצלחה היא {story && 'שלב שעברתם בסיפור, או '}שאלה בתרגול שפתרתם לפחות חצי ממנה.
        {profile.classId && ' הכיתה רואה תמיד את השם והנקודות, וכאן בוחרים מה עוד להראות. המורה של הכיתה רואה תמיד את כל התשובות, מתי תרגלתם וכמה זמן.'}
      </p>
      {card.error && <p className="feedback wrong">{card.error}</p>}
      <ul className="list">
        {STAT_KEYS.map((key) => (
          <li key={key} className="row">
            <span>
              <strong>{STAT_NAMES[key]}</strong>
              <small>{values[key]}</small>
            </span>
            {profile.classId && (
              <label className="check">
                <input
                  type="checkbox"
                  disabled={!card.ready}
                  checked={card.shown.includes(key)}
                  onChange={(e) => card.setShown(key, e.target.checked)}
                />
                להראות לכיתה<span className="sr">: {STAT_NAMES[key]}</span>
              </label>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
