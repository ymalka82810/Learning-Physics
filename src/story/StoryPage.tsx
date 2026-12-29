import { usePreview } from '../account/preview'
import { useSession } from '../account/session'
import { Apple } from './Apples'
import { BackButton } from '../shared/PageHead'
import { StoryMap } from './StoryMap'
import { currentMission, MAX_STARS, missions, starsOf, stageNumber, mainMissions } from './story'

/** הסיפור הוא מפת העולם. למעלה כמה תפוחים נאספו, ולמטה כפתור אחד לשלב הבא. */
export function StoryPage() {
  const { progress } = useSession().profile
  const preview = usePreview()
  const mission = currentMission(progress)
  const stars = missions.reduce((sum, m) => sum + starsOf(progress, m), 0)
  return (
    <>
      <h1 className="sr">סיפור</h1>
      <div className="map-top">
        <BackButton to={preview ? 'games' : ''} place={preview ? 'משחקים' : 'לומדים'} />
        <a href="#/me">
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
