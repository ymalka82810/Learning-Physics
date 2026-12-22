import { useSession } from '../account/session'
import { currentMission } from './story'

/** מי שהגיע לתרגול מהשלב שבו הוא עומד, חוזר אליו בלחיצה. */
export function BackToStory({ subtopicId, primary }: { subtopicId: string; primary?: boolean }) {
  const { profile } = useSession()
  const mission = currentMission(profile.progress)
  if (mission?.subtopicId !== subtopicId) return null
  return (
    <a className={primary ? 'button primary' : 'button'} href={`#/story/${mission.templateId}`}>
      חזרה לשלב: {mission.title}
    </a>
  )
}
