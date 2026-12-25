import { useState } from 'react'
import { achievements, hiddenAchievements, MEDALS } from '../../content/achievements'
import { useSession } from '../account/session'
import { streakOf } from '../game/awards'
import { availableOf, featCounts, featKey, hiddenKey, medalOf } from '../game/feats'
import { dayOf } from '../study/plan'
import { MedalArt } from './Award'
import './awards.css'
import { useGifts } from './Gift'
import { Showcase } from './Showcase'

/** ההישגים: מה כבר יש, וכמה חסר למדליה הבאה. הנסתרים מתגלים רק כשמשיגים אותם */
export function AchievementsPage() {
  const { profile } = useSession()
  const { awards } = profile
  const gifts = useGifts()
  const [shown, setShown] = useState<Omit<Parameters<typeof Showcase>[0], 'onClose'> | null>(null)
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
          const status = next === undefined ? 'כל המדליות שלכם!' : `ל${MEDALS[medal as 0]}: ${next === 1 && one ? one : `${now} מתוך ${next} ${what}`}${available !== undefined && available < next ? '. עוד כאלה יתווספו בהמשך' : ''}`
          const last = targets[(medal - 1) as 0]
          const text = (
            <div>
              <strong>{name}</strong>
              {medal > 0 && !gift && <small className="feat-medal">מדליית {MEDALS[medal - 1]}</small>}
              <small>{how}</small>
              {next !== undefined && (
                <span className="meter">
                  <i style={{ width: `${(now / next) * 100}%` }} />
                </span>
              )}
              <small>{status}</small>
            </div>
          )
          const open = () =>
            setShown({
              title: medal ? `${name}: מדליית ${MEDALS[medal - 1]}` : name,
              art: <MedalArt id={id} medal={medal || undefined} big />,
              why: (
                <>
                  {medal > 0 && <p>קיבלתם על {last === 1 && one ? one : `${last} ${what}`}.</p>}
                  <p>{how}</p>
                  <p>{status}</p>
                </>
              ),
            })
          return (
            <li key={id}>
              {gift ? (
                <>
                  {gifts.box(gift)}
                  {text}
                </>
              ) : (
                <button type="button" className="award-open" onClick={open}>
                  <MedalArt id={id} medal={medal || undefined} />
                  {text}
                </button>
              )}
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
          const medal = <MedalArt id={own ? id : 'secret'} hidden />
          const text = (
            <div>
              <strong>{own ? name : '???'}</strong>
              <small>{own ? `${why}.` : 'עוד לא התגלה'}</small>
            </div>
          )
          const open = () => setShown({ title: own ? name : '???', art: <MedalArt id={own ? id : 'secret'} hidden big />, why: <p>{own ? `${why}.` : 'הישג נסתר. מגלים אותו רק כשמשיגים אותו.'}</p> })
          return (
            <li key={id}>
              {gifts.waiting(key) ? (
                <>
                  {gifts.box(key)}
                  {text}
                </>
              ) : (
                <button type="button" className="award-open" onClick={open}>
                  {medal}
                  {text}
                </button>
              )}
            </li>
          )
        })}
      </ul>
      {shown && <Showcase {...shown} onClose={() => setShown(null)} />}
    </>
  )
}
