import { useSession } from '../account/session'
import { LevelCard } from '../game/ClassPage'
import { gameState } from '../game/rules'
import { StoryMap } from '../story/StoryMap'
import { currentMission, missions } from '../story/story'

/** מסך הבית הוא הסיפור: המשימה הבאה, ומתחתיה המפה. */
export function HomePage({ unseen, waiting }: { unseen: number; waiting: number }) {
  const { profile, role } = useSession()
  const mission = currentMission(profile.progress)
  const first = mission === missions[0]
  return (
    <>
      <h1>שלום, {profile.name.split(' ')[0]}</h1>
      {mission ? (
        <a className="continue" href={`#/story/${mission.subtopicId}`}>
          <strong>{first ? 'להתחיל את הסיפור' : 'להמשיך בסיפור'}</strong>
          <span>
            משימה {missions.indexOf(mission) + 1} מתוך {missions.length}: {mission.title}
          </span>
        </a>
      ) : (
        <p className="ask">סיימתם את הסיפור, והכפר ניצל! ההמשך בדרך. בינתיים אפשר לאסוף את הכוכבים שנשארו.</p>
      )}
      {unseen > 0 && (
        <a className="notice" href="#/messages">
          {unseen === 1 ? 'קיבלת תשובה לפנייה שלך' : `קיבלת תשובות ל־${unseen} פניות`}
        </a>
      )}
      {waiting > 0 && (
        <a className="notice" href="#/admin">
          {waiting === 1 ? 'פנייה חדשה מחכה למענה' : `${waiting} פניות חדשות מחכות למענה`}
        </a>
      )}
      {role?.role === 'head' && (
        <a className="notice" href="#/admin/classes">
          הכיתות שלי: פתיחת כיתה והזמנת תלמידים
        </a>
      )}
      <LevelCard game={gameState(profile.progress)} />
      <StoryMap />
    </>
  )
}
