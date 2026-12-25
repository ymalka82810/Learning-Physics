import { chapters } from '../../content/story'
import { useSession } from '../account/session'
import { PageHead } from '../shared/PageHead'
import './map.css'
import { extraFor } from './Stage'
import { road, Stop } from './StoryMap'
import { isOpen, starsOf } from './story'
import { worldName, worldStages } from './world'

/** מקום מעל השלב העליון ומתחת לתחתון */
const EDGE = 110
/** בין שלב לשלב, עם מקום לשם שמתחתיו */
const STEP = 164

/** תת־העולם של פרק: מפה קטנה משלו. יורדים אליה, ולכן השלב הראשון למעלה */
export function WorldPage({ number }: { number: number }) {
  const { progress } = useSession().profile
  const chapter = chapters[number - 1]
  const inside = chapter ? worldStages(chapter) : []
  if (!chapter || inside.length === 0)
    return (
      <>
        <h1>העולם לא נמצא</h1>
        <a className="button" href="#/story">
          חזרה לסיפור
        </a>
      </>
    )
  const stops = inside.map((mission, i) => ({ mission, x: 50 + 27 * Math.sin(i * 1.1), y: EDGE + (inside.length - 1 - i) * STEP }))
  const height = EDGE * 2 + (inside.length - 1) * STEP
  return (
    <>
      <PageHead to="story" place="סיפור" note={chapter.title} title={worldName(chapter)} />
      <p>שלבים להעשרה ולאתגר. אפשר לדלג עליהם, והתפוחים שתקבלו כאן נספרים לפרק.</p>
      <div className="map world" style={{ height }}>
        <svg className="road" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={road(stops, height)} />
        </svg>
        <ol>
          {stops.map(({ mission, x, y }, i) => (
            <li key={mission.templateId} data-land={chapter.land} style={{ left: `${x}%`, bottom: y }}>
              <Stop mission={mission} extra={extraFor(chapter.land, i)} place={i} side="left" number={i + 1} stars={starsOf(progress, mission)} current={false} open={isOpen(progress, mission)} />
              <small className="bonus-name" aria-hidden="true">
                {mission.title}
              </small>
            </li>
          ))}
        </ol>
      </div>
    </>
  )
}
