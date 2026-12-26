import { GOALS, shareOf, targetOf } from '../../content/grove'
import { useSession } from '../account/session'
import { Loading } from '../nerdy/Loading'
import { PageHead } from '../shared/PageHead'
import { teachesClass } from './card'
import { GrovePicture } from './GrovePicture'
import { shownGoals, storyApples, useGrove, type Grove } from './grove'
import { formatPoints } from './rules'
import { useTeacher } from '../teacher/current'
import './grove.css'

/** הכיתה שאת המטע שלה רואים, והתרומה שלי. מורה רואה את הכיתה שבראש המסך, בלי תרומה */
function useViewed() {
  const { user, profile, role, actualRole } = useSession()
  const { info } = useTeacher()
  if (role) return { classId: info?.id ?? null, me: undefined }
  const studies = profile.classId && !teachesClass(actualRole, profile.classId)
  return { classId: studies ? profile.classId : null, me: studies ? { uid: user.uid, apples: storyApples(profile.progress) } : undefined }
}

function Progress({ grove, done }: { grove: Grove; done: number }) {
  const next = GOALS[done]
  if (!next) return <p className="grove-next">עברתם את כל היעדים. יחד אספתם {formatPoints(grove.total)} תפוחים.</p>
  const target = targetOf(next, grove.members)
  return (
    <>
      <span className="meter grove-meter">
        <i style={{ width: `${target ? Math.min(100, (grove.total / target) * 100) : 0}%` }} />
      </span>
      <p className="grove-next">
        <b dir="ltr">{formatPoints(grove.total)}</b> מתוך <b dir="ltr">{formatPoints(target)}</b> תפוחים, ליעד ״{next.grows}״
      </p>
    </>
  )
}

/** בראש אזור הכיתה: המטע, הפס ליעד הבא והתרומה שלי. נגיעה פותחת את כל היעדים */
export function GroveBanner() {
  const { profile } = useSession()
  const { classId, me } = useViewed()
  const grove = useGrove(classId, me)
  if (!classId || !grove) return null
  const done = shownGoals(grove, me && profile.awards)
  return (
    <a className="grove-banner" href="#/class/grove">
      <strong>המטע של הכיתה</strong>
      <GrovePicture done={done} next />
      <Progress grove={grove} done={done} />
      {me && <small>{me.apples === 1 ? 'תפוח אחד מהם שלכם' : `${formatPoints(me.apples)} מהם שלכם`}</small>}
    </a>
  )
}

/** כל היעדים, מה נוסף למטע בכל אחד ומה מקבלים */
export function GrovePage() {
  const { profile } = useSession()
  const { classId, me } = useViewed()
  const grove = useGrove(classId, me)
  const done = grove ? shownGoals(grove, me && profile.awards) : 0
  return (
    <>
      <PageHead to="class" place="הכיתה" title="המטע של הכיתה" />
      {!classId ? (
        <p>המטע שייך לכיתה. מצטרפים דרך קישור הזמנה.</p>
      ) : !grove ? (
        <Loading />
      ) : (
        <>
          <GrovePicture done={done} next />
          <Progress grove={grove} done={done} />
          <p className="muted">
            כל תפוח שאוספים בסיפור נספר לכולם. {me ? 'בכל יעד מקבל פרס כל מי שתרם לפחות עשירית מהממוצע שלו.' : 'היעדים גדלים לפי מספר התלמידים בכיתה.'}
          </p>
          <ol className="grove-goals">
            {GOALS.map((goal) => (
              <li key={goal.n} data-done={goal.n <= done}>
                <b>{goal.n}</b>
                <div>
                  <strong>{goal.n <= done + 1 ? goal.grows : 'עוד מוקדם לגלות'}</strong>
                  <small>
                    {formatPoints(targetOf(goal, grove.members))} תפוחים בכיתה
                    {me && goal.n > done && ` · שלכם: ${formatPoints(Math.min(me.apples, shareOf(goal)))} מתוך ${formatPoints(shareOf(goal))}`}
                  </small>
                  {me && goal.n <= done + 1 && <small>{goal.reward}</small>}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  )
}
