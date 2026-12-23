import { findSubtopic, topics } from '../../content/topics'
import { isWeak, mistakes } from '../practice/mastery'
import { missions, starsOf } from '../story/story'
import type { SubtopicProgress, Time } from '../shared/types'

export interface Learner {
  uid: string
  name: string
  progress: Record<string, SubtopicProgress>
  lastActive: Time
}

export interface TopicPicture {
  id: string
  title: string
  /** כמה תלמידים ענו על משהו בתת הנושא */
  practiced: number
  /** אחוז ההצלחה בתשובות האחרונות של כולם יחד */
  rate: number
  /** מי טועה בו הרבה, לפי אותו כלל כמו ״כדאי לחזק״ אצל התלמיד */
  weak: { uid: string; name: string }[]
}

/** תתי הנושאים שהכיתה ענתה בהם, מהחלש לחזק */
export function topicPictures(students: Learner[]): TopicPicture[] {
  return topics
    .flatMap((t) => t.subtopics)
    .flatMap(({ id, title }) => {
      let practiced = 0
      let wrong = 0
      let total = 0
      const weak: TopicPicture['weak'] = []
      for (const { uid, name, progress } of students) {
        const own = mistakes(progress[id])
        if (own.total === 0) continue
        practiced++
        wrong += own.wrong
        total += own.total
        if (isWeak(progress[id])) weak.push({ uid, name })
      }
      return practiced ? [{ id, title, practiced, rate: Math.round(((total - wrong) / total) * 100), weak }] : []
    })
    .sort((a, b) => a.rate - b.rate || b.weak.length - a.weak.length)
}

/** כמה ימים בלי כניסה נחשבים היעדרות */
export const AWAY_DAYS = 7
/** כמה ניסיונות בשלב בלי תפוח נחשבים תקיעה */
export const STUCK_TRIES = 2

export interface Stuck {
  uid: string
  name: string
  reasons: string[]
}

/** מי כדאי לגשת אליו, ולמה. מי שיש לו יותר סיבות קודם. story: האם הסיפור מוצג לכיתה */
export function stuckStudents(students: Learner[], now: number, story = true): Stuck[] {
  return students
    .flatMap(({ uid, name, progress, lastActive }) => {
      const reasons: string[] = []
      for (const mission of story ? missions : []) {
        const tries = progress[mission.subtopicId]?.tries?.[mission.templateId] ?? 0
        if (tries >= STUCK_TRIES && starsOf(progress, mission) === 0) reasons.push(`תקוע בשלב ״${mission.title}״: ${tries} ניסיונות בלי הצלחה`)
      }
      const weak = Object.keys(progress).filter((id) => isWeak(progress[id]) && findSubtopic(id))
      if (weak.length > 0) reasons.push(`טועה הרבה ב: ${weak.map((id) => findSubtopic(id)!.subtopic.title).join(', ')}`)
      const days = lastActive ? Math.floor((now - lastActive.toMillis()) / 86_400_000) : 0
      if (days >= AWAY_DAYS) reasons.push(`לא נראה באתר ${days} ימים`)
      else if (!Object.values(progress).some((p) => p.answered > 0)) reasons.push('עוד לא ענה על אף שאלה')
      return reasons.length > 0 ? [{ uid, name, reasons }] : []
    })
    .sort((a, b) => b.reasons.length - a.reasons.length || a.name.localeCompare(b.name, 'he'))
}
