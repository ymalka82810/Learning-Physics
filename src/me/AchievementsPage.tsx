import { achievements, hiddenAchievements, MEDALS } from '../../content/achievements'
import { useSession } from '../account/session'
import { streakOf } from '../game/awards'
import { availableOf, featCounts, featKey, hiddenKey, medalOf } from '../game/feats'
import { dayOf } from '../study/plan'
import { MedalArt } from './Award'
import './awards.css'
import { useGifts } from './Gift'

/** ההישגים: מה כבר יש, וכמה חסר למדליה הבאה. הנסתרים מתגלים רק כשמשיגים אותם */
export function AchievementsPage() {
  const { profile } = useSession()
  const { awards } = profile
  const gifts = useGifts()
  const counts = featCounts(profile, streakOf(profile.daily, dayOf()))
  return (
    <>
      <p className="muted">לכל הישג שלוש מדליות. כסף וזהב נותנים גם קלף נדיר, וזהב נותן מסגרת לתמונה.</p>
      <ul className="feats">
        {achievements.map(({ id, name, what, one, how, targets }) => {
          const medal = medalOf(awards, id)
          const gift = ([3, 2, 1] as const).map((m) => featKey(id, m)).find(gifts.waiting)
          const next: number | undefined = targets[medal as 0]
          const now = Math.min(counts[id]!, next ?? Infinity)
          const available = availableOf(id)
          return (
            <li key={id}>
              {gift ? gifts.box(gift) : <MedalArt id={id} medal={medal || undefined} />}
              <div>
                <strong>{name}</strong>
                {medal > 0 && !gift && <small className="feat-medal">מדליית {MEDALS[medal - 1]}</small>}
                <small>{how}</small>
                {next === undefined ? (
                  <small>כל המדליות שלכם!</small>
                ) : (
                  <>
                    <span className="meter">
                      <i style={{ width: `${(now / next) * 100}%` }} />
                    </span>
                    <small>
                      ל{MEDALS[medal as 0]}: {next === 1 && one ? one : `${now} מתוך ${next} ${what}`}
                      {available !== undefined && available < next && '. עוד כאלה יתווספו בהמשך'}
                    </small>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <h2>הישגים נסתרים</h2>
      <p className="muted">מגלים אותם רק כשמשיגים אותם. כל אחד נותן קלף נדיר.</p>
      <ul className="feats">
        {hiddenAchievements.map(({ id, name, why }) => {
          const key = hiddenKey(id)
          const own = !!awards && key in awards
          return (
            <li key={id}>
              {gifts.waiting(key) ? gifts.box(key) : <MedalArt id={own ? id : 'secret'} hidden />}
              <div>
                <strong>{own ? name : '???'}</strong>
                <small>{own ? `${why}.` : 'עוד לא התגלה'}</small>
              </div>
            </li>
          )
        })}
      </ul>
      {gifts.dialog}
    </>
  )
}
