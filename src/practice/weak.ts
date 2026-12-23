import type { SubtopicProgress } from '../shared/types'
import { playable } from '../study/plan'
import { isWeak, mistakes } from './mastery'

/** ״השלמות״: תתי הנושאים שלפי התשובות האחרונות התלמיד טועה בהם הרבה. הקשה ביותר ראשון */
export function weakSubtopics(progress: Record<string, SubtopicProgress>, open: (id: string) => boolean) {
  const rate = (id: string) => mistakes(progress[id]).wrong / mistakes(progress[id]).total
  return playable.filter((s) => open(s.id) && isWeak(progress[s.id])).sort((a, b) => rate(b.id) - rate(a.id))
}
