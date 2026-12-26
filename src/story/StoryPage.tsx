import { useSession } from '../account/session'
import { formatPoints, gameState } from '../game/rules'
import { Apple } from './Apples'
import { BackButton } from '../shared/PageHead'
import { StoryMap } from './StoryMap'
import { currentMission, MAX_STARS, missions, starsOf, stageNumber, mainMissions } from './story'

/** הסיפור הוא מפת העולם. למעלה איפה עומדים, ולמטה כפתור אחד לשלב הבא. */
export function StoryPage() {
  const { progress } = useSession().profile
  const game = gameState(progress)
  const mission = currentMission(progress)
  const stars = missions.reduce((sum, m) => sum + starsOf(progress, m), 0)
  return (
    <>
      <h1 className="sr">סיפור</h1>
      <div className="map-top">
        <BackButton to="" place="לומדים" />
        <a href="#/me">
          <strong>דרגה {game.level}</strong>
          <span>{formatPoints(game.points)} נקודות</span>
          <span>
            <Apple />{' '}
            {stars} מתוך {missions.length * MAX_STARS}
            <span className="sr"> תפוחים</span>
          </span>
        </a>
      </div>
      <StoryMap />
      {mission && (
        <a className="button primary big map-play" href={`#/story/${mission.templateId}`}>
          {mission === mainMissions[0] ? 'מתחילים!' : `לשלב ${stageNumber(mission)}`}
        </a>
      )}
    </>
  )
}
