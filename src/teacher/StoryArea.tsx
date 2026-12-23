import { loadClassStudents, type ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { auth } from '../shared/firebase'
import { currentMission, missions } from '../story/story'
import { storyShown } from '../study/plan'
import { useClassPlan } from '../study/useStudyPlan'
import { TeacherArea } from './TeacherArea'
import { usePlanSaver } from './usePlanSaver'

const SHOW = [
  { value: 'shown', name: 'מוצג לתלמידים' },
  { value: 'hidden', name: 'מוסתר' },
] as const

/** אזור הסיפור של המורה: האם הכיתה רואה אותו, ולאן כל תלמיד הגיע. */
export function StoryArea({ classId }: { classId?: string }) {
  return (
    <TeacherArea title="סיפור" classId={classId} path={(id) => `story/class/${id}`}>
      {(info) => <Story key={info.id} info={info} />}
    </TeacherArea>
  )
}

function Story({ info }: { info: ClassInfo }) {
  const plan = useClassPlan(info.id)
  const { error, save } = usePlanSaver(info.id)
  if (plan === undefined) return <Loading />
  const shown = storyShown(plan)
  return (
    <>
      <Picker label="הסיפור בכיתה הזאת" value={shown ? 'shown' : 'hidden'} options={[...SHOW]} onChange={(next) => save({ 'plan.story': next === 'shown' })} />
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
      <p className="muted">{shown ? 'התלמידים מתקדמים בסיפור לפי הסדר, כל אחד בקצב שלו.' : 'התלמידים לא רואים שיש סיפור. מה שכבר השיגו בו נשמר, ויחזור אם תציגו אותו.'}</p>
      {shown && <Reached info={info} />}
    </>
  )
}

function Reached({ info }: { info: ClassInfo }) {
  const { data, error } = useLoaded(() => loadClassStudents(info.id))
  if (error) return <p className="feedback wrong">{error}</p>
  if (!data) return <Loading />
  const students = data.filter((s) => s.uid !== auth.currentUser?.uid)
  return (
    <>
      <h2>לאן הגיעו</h2>
      {students.length === 0 && <p className="muted">עוד לא הצטרפו תלמידים ל{info.name}.</p>}
      <ul className="list">
        {students.map((s) => {
          const mission = currentMission(s.progress)
          return (
            <li key={s.uid}>
              <a className="row" href={`#/admin/${info.id}/student/${s.uid}`}>
                <span>
                  <strong>{s.name}</strong>
                  <small>{mission ? mission.title : 'כל השלבים הושלמו'}</small>
                </span>
                {mission && (
                  <small className="count">
                    שלב {missions.indexOf(mission) + 1} מתוך {missions.length}
                  </small>
                )}
              </a>
            </li>
          )
        })}
      </ul>
    </>
  )
}
