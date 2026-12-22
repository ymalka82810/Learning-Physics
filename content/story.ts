import type { Chapter, Mission } from '../src/story/mission'
import { newtonStages } from './newton/stages'
import { lawMissions, slopeMissions } from './newton/story'
import { findSubtopic } from './topics'
import { velocityStages } from './velocity/stages'
import { speedingMissions, steadyMissions } from './velocity/story'

const sideStages = [...velocityStages, ...newtonStages]

/** לכל תת נושא כמה שלבים, לפי סדר התבניות שלו: מהקלה לקשה. המשימה הגדולה נמצאת ביניהם. */
function stages(big: Mission[]): Mission[] {
  return big.flatMap((mission) =>
    findSubtopic(mission.subtopicId)!.subtopic.templates.map(
      (t) => [mission, ...sideStages].find((s) => s.templateId === t.id)!,
    ),
  )
}

/** הסיפור כולו, לפי הסדר. */
export const chapters: Chapter[] = [
  { title: 'פרק 1: יוצאים לדרך', land: 'road', missions: stages(steadyMissions) },
  { title: 'פרק 2: מרוץ נגד הסערה', land: 'storm', missions: stages(speedingMissions) },
  { title: 'פרק 3: בהר, בלי כביש', land: 'snow', missions: stages(lawMissions) },
  { title: 'פרק 4: הכפר', land: 'village', missions: stages(slopeMissions) },
]

/** מה שיבוא אחרי הפרק האחרון */
export const comingSoon = ['נפילה חופשית', 'זריקה אופקית', 'אנרגיה', 'תנע', 'תנועה מעגלית', 'לוויינים']
