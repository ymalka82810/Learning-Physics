import { Doodle } from '../nerdy/Doodle'
import { Empty, Framed } from '../shared/Framed'
import { useState } from 'react'
import { loadClassStudents, type ClassInfo } from '../admin/data'
import { useLoaded } from '../admin/useLoaded'
import { Loading } from '../nerdy/Loading'
import { Picker } from '../play/Picker'
import { auth } from '../shared/firebase'
import { Warning } from '../shared/Confirm'
import { currentMission, stageNumber, mainMissions } from '../story/story'
import { storyShown } from '../study/plan'
import { useClassPlan } from '../study/useStudyPlan'
import { TeacherArea } from './TeacherArea'
import { usePlanSaver } from './usePlanSaver'

const SHOW = [
  { value: 'shown', name: 'מוצג לתלמידים' },
  { value: 'hidden', name: 'מוסתר' },
] as const

/** אזור הסיפור של המורה: האם הכיתה רואה אותו, ולאן כל תלמיד הגיע. */
export function StoryArea() {
  return (
    <TeacherArea title="סיפור">
      {(info) => (
        <Framed>
          <Story key={info.id} info={info} />
        </Framed>
      )}
    </TeacherArea>
  )
}

function Story({ info }: { info: ClassInfo }) {
  const plan = useClassPlan(info.id)
  const { error, save } = usePlanSaver(info.id)
  const [hiding, setHiding] = useState(false)
  if (plan === undefined) return <Loading />
  const shown = storyShown(plan)
  return (
    <>
      <div className="card picture-pick">
        <Doodle name="mountain" />
        <Picker label="הסיפור בכיתה הזאת" value={shown ? 'shown' : 'hidden'} options={[...SHOW]} onChange={(next) => (next === 'hidden' && shown ? setHiding(true) : save({ 'plan.story': next === 'shown' }))} />
      </div>
      {hiding && (
        <Warning title="להסתיר את הסיפור?" action="כן, להסתיר" onConfirm={async () => save({ 'plan.story': false })} onClose={() => setHiding(false)}>
          <p>הוא ייעלם מיד אצל תלמידי {info.name}, גם אצל מי שבאמצע שלב. ההתקדמות נשמרת ותחזור אם תציגו אותו.</p>
        </Warning>
      )}
      {error && (
        <p className="feedback wrong" role="alert">
          {error}
        </p>
      )}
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
      {students.length === 0 && <Empty picture="house">עוד לא הצטרפו תלמידים ל{info.name}.</Empty>}
      <ul className="list cards">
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
                    שלב {stageNumber(mission)} מתוך {mainMissions.length}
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
