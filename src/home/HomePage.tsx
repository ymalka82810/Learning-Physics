import { useSession } from '../account/session'
import { formatPoints, gameState } from '../game/rules'
import { Apple } from '../story/Apples'
import { StoryMap } from '../story/StoryMap'
import { currentMission, MAX_STARS, missions, starsOf } from '../story/story'

/** מסך הבית הוא מפת העולם. למעלה איפה עומדים, ולמטה כפתור אחד לשלב הבא. */
export function HomePage() {
  const { progress } = useSession().profile
  const game = gameState(progress)
  const mission = currentMission(progress)
  const stars = missions.reduce((sum, m) => sum + starsOf(progress, m), 0)
  return (
    <>
      <h1 className="sr">מפת העולם</h1>
      <a className="map-top" href="#/me">
        <strong>רמה {game.level}</strong>
        <span>{formatPoints(game.points)} נקודות</span>
        <span>
          <Apple />{' '}
          {stars} מתוך {missions.length * MAX_STARS}
          <span className="sr"> תפוחים</span>
        </span>
      </a>
      <StoryMap />
      {mission && (
        <a className="button primary big map-play" href={`#/story/${mission.templateId}`}>
          {mission === missions[0] ? 'מתחילים!' : `לשלב ${missions.indexOf(mission) + 1}`}
        </a>
      )}
    </>
  )
}
