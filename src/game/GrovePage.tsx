import { useEffect, useState } from 'react'
import { GOALS, targetOf } from '../../content/grove'
import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { Loading } from '../nerdy/Loading'
import { playBuildUp, wakeSound } from '../me/sound'
import { PageHead } from '../shared/PageHead'
import { Tile } from '../shared/Tiles'
import { useTeacher } from '../teacher/current'
import { teachesClass } from './card'
import { GrovePicture } from './GrovePicture'
import { Board } from './Leaderboard'
import { markSeen, seenGoals, shownGoals, storyApples, useGrove, type Grove } from './grove'
import { formatPoints } from './rules'
import './grove.css'

/** הכיתה שאת המטע שלה רואים, והתרומה שלי. מורה רואה את הכיתה שבראש המסך, בלי תרומה */
function useViewed() {
  const { user, profile, role, actualRole } = useSession()
  const { info } = useTeacher()
  if (role) return { uid: user.uid, classId: info?.id ?? null, me: undefined }
  const studies = profile.classId && !teachesClass(actualRole, profile.classId)
  return { uid: user.uid, classId: studies ? profile.classId : null, me: studies ? { uid: user.uid, apples: storyApples(profile.progress) } : undefined }
}

/** המשבצת באזור הכיתה. התג אומר שהמטע צמח מאז הביקור האחרון */
export function GroveTile() {
  const { uid, classId, me } = useViewed()
  const grove = useGrove(classId, me)
  if (!classId) return null
  const { profile } = useSession()
  const grew = !!grove && shownGoals(grove, me && profile.awards) > seenGoals(uid, classId)
  return (
    <Tile wide href="#/class/grove" name="המטע" picture={<Doodle name="apple" />} badge={grew ? 1 : 0}>
      {grew ? 'המטע צמח! בואו לראות' : 'התפוחים של כל הכיתה יחד'}
    </Tile>
  )
}

function Progress({ grove, done }: { grove: Grove; done: number }) {
  const next = GOALS[done]
  if (!next) return <p className="grove-next">המטע גדל עד הסוף. יחד אספתם {formatPoints(grove.total)} תפוחים.</p>
  const target = targetOf(next, grove.members)
  return (
    <>
      <span className="meter grove-meter">
        <i style={{ width: `${target ? Math.min(100, (grove.total / target) * 100) : 0}%` }} />
      </span>
      <p className="grove-next">
        <b dir="ltr">{formatPoints(grove.total)}</b> מתוך <b dir="ltr">{formatPoints(target)}</b> תפוחים עד לצמיחה הבאה
      </p>
    </>
  )
}

/** כמה זמן נמשכת צמיחה של תוספת אחת (grove.css) */
export const GROW_MS = 1100

/** הציור, ואם המטע צמח מאז הביקור האחרון: התוספות החדשות צומחות אחת אחרי השנייה */
function Growing({ uid, classId, done }: { uid: string; classId: string; done: number }) {
  // נקבע בכניסה, כדי שסימון ״ראיתי״ לא יעצור את האנימציה באמצע
  const [from] = useState(() => Math.min(seenGoals(uid, classId), done))
  const fresh = done - from
  useEffect(() => {
    markSeen(uid, classId, done)
  }, [uid, classId, done])
  useEffect(() => {
    if (!fresh || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timers = Array.from({ length: fresh }, (_, i) =>
      window.setTimeout(() => {
        wakeSound()
        playBuildUp(GROW_MS / 1000)
        navigator.vibrate?.([30, 60, 40])
      }, i * GROW_MS),
    )
    return () => timers.forEach(clearTimeout)
  }, [fresh])
  return (
    <>
      {fresh > 0 && (
        <p className="grove-grew" role="status">
          המטע צמח!
        </p>
      )}
      <GrovePicture done={done} from={from} />
    </>
  )
}

/** המטע, ודירוג לפי מספר התפוחים שכל אחד הביא */
export function GrovePage() {
  const { uid, classId, me } = useViewed()
  const { profile } = useSession()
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
          <Growing key={classId} uid={uid} classId={classId} done={done} />
          <Progress grove={grove} done={done} />
          <h2>מי הביא הכי הרבה תפוחים</h2>
          <Board players={grove.ranking} apples />
        </>
      )}
    </>
  )
}
