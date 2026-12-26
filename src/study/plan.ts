import { topics } from '../../content/topics'
import type { Subtopic } from '../questions/types'
import type { SubtopicProgress } from '../shared/types'
import { isOpen, missions } from '../story/story'

/** מה המורה פתח לכיתה, נשמר במסמך שלה. כל שדה נכתב רק כשהמורה נוגע בו */
export interface StudyPlan {
  /** האם התרגול לפי ציר לימוד. בלעדיו, או כשהוא כבוי, כל הנושאים פתוחים */
  on?: boolean
  /** מאיזה יום כל תת נושא פתוח, למשל 2026-12-23. תת נושא שחסר כאן סגור */
  opens?: Record<string, string>
  /** false כשהמורה הסתיר את הסיפור */
  story?: boolean
  /** false כשהמורה כיבה את החזרה היומית */
  daily?: boolean
}

export const storyShown = (plan: StudyPlan | null) => plan?.story !== false
export const dailyShown = (plan: StudyPlan | null) => plan?.daily !== false

/** היום לפי השעון של המכשיר, בצורה שאפשר להשוות: 2026-12-23 */
export function dayOf(date = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

export function addDays(day: string, days: number) {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return dayOf(new Date(y, m - 1, d + days))
}

/** 2026-01-05 מוצג כ־5.1.2026 */
export const showDay = (day: string) => day.split('-').map(Number).reverse().join('.')

/** כל תתי הנושאים שיש בהם שאלות, לפי הסדר */
export const playable: Subtopic[] = topics.flatMap((t) => t.subtopics).filter((s) => s.templates.length > 0)

/** האם תת הנושא פתוח לכיתה. מה שסגור לא מוזכר אצל התלמידים בשום רשימה */
export const isStudied = (plan: StudyPlan | null, subtopicId: string, day: string) =>
  !plan?.on || (plan.opens?.[subtopicId] ?? '9999') <= day

/**
 * לאילו תתי נושאים אפשר להיכנס: מה שפתוח לכיתה, וגם מה שכבר הגיעו אליו בסיפור,
 * כי מי שנכשל בשלב נשלח לתרגל אותו. ברשימות משתמשים ב־isStudied.
 */
export const canPractice = (plan: StudyPlan | null, subtopicId: string, day: string, progress: Record<string, SubtopicProgress>) =>
  isStudied(plan, subtopicId, day) || (storyShown(plan) && missions.some((m) => m.subtopicId === subtopicId && isOpen(progress, m)))

/** הנושאים שבהם לומדים חיכוך */
const FRICTION = ['newton-8', 'newton-10']

/** משנפתח אחד מנושאי החיכוך, על התגית הגדולה חרוטים מקדמי החיכוך של החומר שלה */
export const frictionOpen = (plan: StudyPlan | null, day: string, progress: Record<string, SubtopicProgress>) =>
  FRICTION.some((id) => canPractice(plan, id, day, progress))

/** בהפעלה הראשונה הכול נשאר פתוח, והמנהל סוגר או דוחה מה שעוד לא נלמד */
export const firstOpens = (day: string): Record<string, string> => Object.fromEntries(playable.map((s) => [s.id, day]))
