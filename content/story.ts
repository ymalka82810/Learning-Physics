import type { Chapter } from '../src/story/mission'
import { lawMissions, slopeMissions } from './newton/story'
import { speedingMissions, steadyMissions } from './velocity/story'

/** הסיפור כולו, לפי הסדר. לכל תת נושא משימה אחת. */
export const chapters: Chapter[] = [
  { title: 'פרק 1: יוצאים לדרך', missions: steadyMissions },
  { title: 'פרק 2: מרוץ נגד הסערה', missions: speedingMissions },
  { title: 'פרק 3: בהר, בלי כביש', missions: lawMissions },
  { title: 'פרק 4: הכפר', missions: slopeMissions },
  {
    title: 'ההמשך',
    missions: [],
    soon: ['נפילה חופשית', 'זריקה אופקית', 'אנרגיה', 'תנע', 'תנועה מעגלית', 'לוויינים'],
  },
]
