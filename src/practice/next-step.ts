import { findSubtopic } from '../../content/topics'
import type { Daily, SubtopicProgress } from '../shared/types'
import { currentMission, missions } from '../story/story'
import { dayOf, isStudied, storyShown, type StudyPlan } from '../study/plan'
import { isClosed, showDue, timeLeft } from '../tasks/deadline'
import { answeredCount } from '../tasks/grade'
import { isDone, type Task, type Work } from '../tasks/tasks'
import { dailyState } from './daily'
import { mistakes } from './mastery'
import { weakSubtopics } from './weak'

/** מטלה שנסגרת בתוך הזמן הזה באה לפני הכול */
export const URGENT_MS = 48 * 60 * 60_000

export interface NextStep {
  title: string
  why: string
  action: string
  href: string
}

interface Input {
  /** null למי שלא מקבל מטלות */
  tasks: { tasks: Task[]; work: Record<string, Work> } | null
  daily: Daily | undefined
  progress: Record<string, SubtopicProgress>
  plan: StudyPlan | null
  now: number
}

/**
 * ״הדבר הבא שלך״, המלצה אחת. לפי הסדר: מטלה שעומדת להיסגר, החזרה היומית, מטלה שמחכה,
 * נושא חלש, השלב בסיפור, ואם עברו הכול, מבחן לדוגמה. בכיתה בלי סיפור מגיעים לתרגול.
 */
export function nextStep({ tasks, daily, progress, plan, now }: Input): NextStep {
  const day = dayOf(new Date(now))
  const due = (t: Task) => t.due?.toMillis() ?? Infinity
  const open = (tasks?.tasks ?? [])
    .filter((t) => !isDone(t, tasks!.work[t.id]) && !isClosed(t, now))
    .sort((a, b) => (due(a) === due(b) ? 0 : due(a) - due(b)))
  const task = open[0]
  const taskStep = (t: Task): NextStep => ({
    title: `מטלה: ${t.title}`,
    why: t.due ? `להגיש עד ${showDue(t.due.toDate(), new Date(now))}, נשארו ${timeLeft(due(t), now)}.` : 'המורה מחכה לתשובות שלכם.',
    action: answeredCount(t, tasks!.work[t.id]) ? 'להמשיך במטלה' : 'להתחיל את המטלה',
    href: `#/tasks/${t.id}`,
  })
  if (task && due(task) - now <= URGENT_MS) return taskStep(task)

  const review = dailyState(daily, plan, day)
  // למי שעוד לא פתר כלום אין על מה לחזור, והוא מתחיל בסיפור
  if (review && !review.finished && Object.keys(progress).length > 0)
    return {
      title: 'החזרה היומית',
      why: review.done > 0 ? `עניתם על ${review.done} מתוך ${review.all}.` : 'שלוש שאלות קצרות ממה שכבר למדתם.',
      action: review.done > 0 ? 'להמשיך' : 'מתחילים',
      href: '#/practice/daily',
    }
  if (task) return taskStep(task)

  const weak = weakSubtopics(progress, (id) => isStudied(plan, id, day))[0]
  if (weak) {
    const { wrong, total } = mistakes(progress[weak.id])
    return {
      title: `לחזק את ״${weak.title}״`,
      why: `טעיתם ב־${wrong} מתוך ${total} התשובות האחרונות בנושא.`,
      action: 'לתרגל',
      href: `#/practice/${weak.id}`,
    }
  }

  if (!storyShown(plan)) return { title: 'תרגול', why: 'בוחרים נושא ומתחילים לפתור.', action: 'לנושאים', href: '#/practice' }
  const mission = currentMission(progress)
  if (mission)
    return {
      title: `שלב ${missions.indexOf(mission) + 1}: ${mission.title}`,
      why: `ממשיכים בסיפור, בנושא ״${findSubtopic(mission.subtopicId)!.subtopic.title}״.`,
      action: 'לשלב',
      href: `#/story/${mission.templateId}`,
    }
  return { title: 'מבחן לדוגמה', why: 'עברתם את כל השלבים. אפשר לבדוק את עצמכם מול השעון.', action: 'להתחיל', href: '#/practice/exam' }
}
