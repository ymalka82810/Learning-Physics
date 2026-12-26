import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { GOALS, smallPlants, targetOf } from '../../content/grove'
import { useSession } from '../account/session'
import { Doodle } from '../nerdy/Doodle'
import { Loading } from '../nerdy/Loading'
import { playGrowth, stopSound, wakeSound } from '../me/sound'
import { BackButton, PageHead } from '../shared/PageHead'
import { Tile } from '../shared/Tiles'
import { useTeacher } from '../teacher/current'
import { teachesClass } from './card'
import { GrovePicture, plotAt, spotAt } from './GrovePicture'
import { Board } from './Leaderboard'
import { markSeen, markSmall, seenGoals, seenSmall, shownGoals, storyApples, useGrove, type Grove } from './grove'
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
  const { profile } = useSession()
  const grove = useGrove(classId, me)
  if (!classId) return null
  const done = grove ? shownGoals(grove, me && profile.awards) : 0
  const grew = !!grove && (done > seenGoals(uid, classId) || smallPlants(grove.total, grove.members, done) > seenSmall(uid, classId))
  return (
    <Tile wide href="#/class/grove" name="המטע" picture={<Doodle name="apple" />} badge={grew ? 1 : 0}>
      {grew ? 'המטע צמח! בואו לראות' : 'התפוחים של כל הכיתה יחד'}
    </Tile>
  )
}

/** כמה זמן נמשכת צמיחה של תוספת אחת (grove.css) */
export const GROW_MS = 1100

/** גרירה בעכבר. באצבע הגלילה של הדפדפן עצמו עושה את זה */
function useMouseDrag() {
  const last = useRef<{ x: number; y: number; moved: number } | null>(null)
  return {
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (e.pointerType === 'mouse') last.current = { x: e.clientX, y: e.clientY, moved: 0 }
    },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      const at = last.current
      if (!at || !e.buttons) return
      e.currentTarget.scrollBy(at.x - e.clientX, at.y - e.clientY)
      last.current = { x: e.clientX, y: e.clientY, moved: at.moved + Math.abs(at.x - e.clientX) + Math.abs(at.y - e.clientY) }
    },
    // גרירה שמסתיימת על חלקה איננה לחיצה עליה
    onClickCapture(e: { stopPropagation(): void }) {
      if ((last.current?.moved ?? 0) > 6) e.stopPropagation()
      last.current = null
    },
  }
}

function Trophy() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.5 4.500 3.4 4.800M17 6h3c0 3-1.500 4.500-3.400 4.800M12 14v4M8 20h8" />
    </svg>
  )
}

/** האי שגוררים, ומעליו: כפתור הדירוג, ההתקדמות, והסבר על החלקה שנגעו בה */
function Island({ uid, classId, grove, done }: { uid: string; classId: string; grove: Grove; done: number }) {
  const small = smallPlants(grove.total, grove.members, done)
  // נקבע בכניסה, כדי שסימון ״ראיתי״ לא יעצור את האנימציה באמצע
  const [from] = useState(() => Math.min(seenGoals(uid, classId), done))
  const [smallFrom] = useState(() => Math.min(seenSmall(uid, classId), small))
  const [picked, setPicked] = useState(0)
  const view = useRef<HTMLDivElement>(null)
  const ranking = useRef<HTMLDialogElement>(null)
  // הדירוג נבנה בכל פתיחה מחדש, כדי שהכניסה שלו תרוץ שוב
  const [ranked, setRanked] = useState(false)
  const drag = useMouseDrag()
  const fresh = done - from
  const freshSmall = small - smallFrom

  useEffect(() => {
    markSeen(uid, classId, done)
    markSmall(uid, classId, small)
  }, [uid, classId, done, small])

  /** מביא לאמצע המסך מקום באי, שנתון באחוזים */
  const center = (at: { x: number; y: number }, behavior: ScrollBehavior) => {
    const box = view.current
    const island = box?.querySelector<HTMLElement>('.grove-island')
    if (!box || !island) return
    box.scrollTo({ left: island.offsetLeft + (island.offsetWidth * at.x) / 100 - box.clientWidth / 2, top: island.offsetTop + (island.offsetHeight * at.y) / 100 - box.clientHeight / 2, behavior })
  }

  // פותחים על מה שחדש. ואם אין חדש, על החלקה הבאה בתור
  useLayoutEffect(() => {
    const first = fresh > 0 ? plotAt(from + 1) : freshSmall > 0 && smallFrom > 0 ? spotAt(smallFrom) : plotAt(Math.min(done + 1, GOALS.length))
    center(first, 'auto')
  }, [])

  useEffect(() => {
    if ((!fresh && !freshSmall) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    wakeSound()
    playGrowth(Math.max(fresh, 1), GROW_MS / 1000)
    // כשצומחות כמה תוספות, המסך עובר מאחת לאחת
    const moves = Array.from({ length: Math.max(0, fresh - 1) }, (_, i) => window.setTimeout(() => center(plotAt(from + i + 2), 'smooth'), (i + 1) * GROW_MS + 200))
    return () => {
      moves.forEach(clearTimeout)
      stopSound()
    }
  }, [fresh, freshSmall])

  const next = GOALS[done]
  const target = next ? targetOf(next, grove.members) : 0
  const missing = picked > done ? Math.max(0, targetOf(GOALS[picked - 1]!, grove.members) - grove.total) : 0

  return (
    <div className="grove-screen">
      <div className="grove-view" ref={view} {...drag} onClick={() => setPicked(0)}>
        <GrovePicture
          done={done}
          small={small}
          from={from}
          smallFrom={smallFrom}
          onPick={(n) => window.setTimeout(() => setPicked(n))}
        />
      </div>
      <div className="grove-top">
        <BackButton to="class" place="הכיתה" />
        <h1>המטע של הכיתה</h1>
      </div>
      <button type="button" className="grove-trophy" aria-label="דירוג: מי הביא הכי הרבה תפוחים" onClick={() => {
        setRanked(true)
        ranking.current?.showModal()
      }}>
        <Trophy />
      </button>
      <div className="grove-bottom">
        {(fresh > 0 || freshSmall > 0) && (
          <p className="grove-grew" role="status">
            המטע צמח!
          </p>
        )}
        {picked > 0 && (
          <p className="grove-note" role="status">
            {picked > done ? (
              <>
                <b>חלקה {picked}</b> עוד ריקה. חסרים לכיתה <b dir="ltr">{formatPoints(missing)}</b> תפוחים.
              </>
            ) : (
              <>
                <b>חלקה {picked}</b> כבר צמחה.
              </>
            )}
          </p>
        )}
        <div className="grove-progress">
          {next ? (
            <>
              <span className="meter grove-meter">
                <i style={{ width: `${target ? Math.min(100, (grove.total / target) * 100) : 0}%` }} />
              </span>
              <p>
                <b dir="ltr">{formatPoints(grove.total)}</b> מתוך <b dir="ltr">{formatPoints(target)}</b> תפוחים עד לצמיחה הבאה
              </p>
            </>
          ) : (
            <p>המטע גדל עד הסוף. יחד אספתם {formatPoints(grove.total)} תפוחים.</p>
          )}
        </div>
      </div>
      <dialog ref={ranking} className="grove-ranking" aria-labelledby="grove-ranking-title" onClose={() => setRanked(false)}>
        <header>
          <button type="button" className="back" aria-label="חזרה למטע" onClick={() => ranking.current?.close()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12.4c5-.7 10-.6 15.4-.3M13.2 5.8c1.8 2.3 3.9 4.4 6.4 6.3-2.6 1.6-4.8 3.6-6.6 6.1" />
            </svg>
          </button>
          <h2 id="grove-ranking-title">מי הביא הכי הרבה תפוחים</h2>
        </header>
        {ranked && <Board players={grove.ranking} apples pin />}
      </dialog>
    </div>
  )
}

/** המטע: אי שגוררים, ודירוג לפי מספר התפוחים שכל אחד הביא */
export function GrovePage() {
  const { uid, classId, me } = useViewed()
  const { profile } = useSession()
  const grove = useGrove(classId, me)
  if (classId && grove) return <Island key={classId} uid={uid} classId={classId} grove={grove} done={shownGoals(grove, me && profile.awards)} />
  return (
    <>
      <PageHead to="class" place="הכיתה" title="המטע של הכיתה" />
      {!classId ? <p>המטע שייך לכיתה. מצטרפים דרך קישור הזמנה.</p> : <Loading />}
    </>
  )
}
