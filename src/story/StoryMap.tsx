import { chapters } from '../../content/story'
import { useSession } from '../account/session'
import { Stars } from './Stars'
import { currentMission, isOpen, missions, starsOf } from './story'

/** מפת הסיפור: מה כבר עברו, איפה עומדים ומה מחכה. */
export function StoryMap() {
  const { profile, role } = useSession()
  const { progress } = profile
  const current = currentMission(progress)
  return chapters.map((chapter) => (
    <section key={chapter.title}>
      <h2>{chapter.title}</h2>
      <ol className="path">
        {chapter.missions.map((m) => {
          const stars = starsOf(progress, m.subtopicId)
          const open = isOpen(progress, m.subtopicId)
          const state = m === current ? 'current' : stars > 0 ? 'done' : 'locked'
          const row = (
            <>
              <span className="node" data-state={state}>
                {missions.indexOf(m) + 1}
              </span>
              <span>
                {m.title}
                {state === 'locked' && <span className="sr"> (נעולה)</span>}
              </span>
              {stars > 0 && <Stars count={stars} />}
            </>
          )
          return (
            <li key={m.subtopicId} data-state={state}>
              {open || role ? <a href={`#/story/${m.subtopicId}`}>{row}</a> : row}
            </li>
          )
        })}
      </ol>
      {chapter.soon && <p className="muted">בקרוב: {chapter.soon.join(', ')}.</p>}
    </section>
  ))
}
