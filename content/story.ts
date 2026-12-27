import type { Chapter, Mission } from '../src/story/mission'
import { extras, stageExtras } from './extra'
import { circleMissions, circleStages } from './circle/stages'
import { fallStages } from './fall/stages'
import { fallMissions } from './fall/story'
import { mathMissions, mathStages } from './math/stages'
import { newtonStages } from './newton/stages'
import { differentMissions, differentStages } from './newton/different-stages'
import { springMissions, springStages } from './newton/spring-stages'
import { lawMissions, slopeMissions } from './newton/story'
import { findSubtopic } from './topics'
import { unitStages } from './units/stages'
import { unitMissions } from './units/story'
import { velocityStages } from './velocity/stages'
import { speedingMissions, steadyMissions } from './velocity/story'
import { levelled } from './story-levels'

const sideStages = [...unitStages, ...velocityStages, ...fallStages, ...newtonStages, ...mathStages, ...springStages, ...differentStages, ...circleStages, ...stageExtras.map((e) => e.mission)]

/** שאלות שיש רק בתרגול, בלי שלב במפה */
const practiceOnly = new Set(extras.map((e) => e.template.id))

/** לכל תת נושא כמה שלבים, לפי סדר התבניות שלו: מהקלה לקשה. המשימה הגדולה נמצאת ביניהם. */
function stages(big: Mission[]): Mission[] {
  return big.flatMap((mission) =>
    findSubtopic(mission.subtopicId)!.subtopic.templates.filter((t) => !practiceOnly.has(t.id)).map(
      (t) => levelled([mission, ...sideStages].find((s) => s.templateId === t.id)!),
    ),
  )
}

/** הסיפור כולו, לפי הסדר. */
export const chapters: Chapter[] = [
  { title: 'פרק 1: יוצאים לדרך', land: 'road', happened: 'בלילה סערה חסמה את הכביש, וכפר ההר נשאר מנותק. אין בו מספיק אוכל ותרופות, ולכן יוצאים אליו עם ציוד.', missions: stages([...unitMissions, ...mathMissions, ...steadyMissions]) },
  { title: 'פרק 2: מרוץ נגד הסערה', land: 'storm', happened: 'הסערה מתחזקת: עצים נופלים, ומפולת סגרה את הכביש. צריך להגיע להר לפניה.', missions: stages([...speedingMissions, ...fallMissions]) },
  { title: 'פרק 3: בהר, בלי כביש', land: 'snow', happened: 'המפולת הכריחה אתכם לעלות בדרך עפר. למעלה יש חול, קרח ושלג, ואת הציוד מעבירים בכל דרך שאפשר.', missions: stages([...lawMissions, ...springMissions]) },
  { title: 'פרק 4: הכפר', land: 'village', happened: 'הגעתם לכפר. עכשיו צריך לפרוק את האוכל ולהוריד את התרופות בלי שדבר ייפול.', missions: stages([...slopeMissions, ...differentMissions]) },
  { title: 'פרק 5: היריד', land: 'fair', happened: 'הכפר ניצל, וחוגגים ביריד: קרוסלה, גלגל ענק ורכבת הרים. לפני שמישהו עולה עליהם צריך לחשב.', missions: stages(circleMissions) },
]

/** מה שיבוא אחרי הפרק האחרון */
export const comingSoon = ['אנרגיה', 'תנע', 'לוויינים']
