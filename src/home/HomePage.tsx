import { useSession } from '../account/session'
import { formatPoints, gameState } from '../game/rules'
import { StoryMap } from '../story/StoryMap'
import { currentMission, missions } from '../story/story'

/** מסך הבית הוא הסיפור: המשימה הבאה, ומתחתיה המפה. */
export function HomePage() {
  const { profile } = useSession()
  const game = gameState(profile.progress)
  const mission = currentMission(profile.progress)
  const first = mission === missions[0]
  return (
    <>
      <header className="me">
        <h1>שלום, {profile.name.split(' ')[0]}</h1>
        <a className="level" href="#/me">
          <strong>רמה {game.level}</strong>
          <span>{formatPoints(game.points)} נקודות</span>
        </a>
      </header>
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
      <StoryMap />
    </>
  )
}
