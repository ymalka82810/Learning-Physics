import type { Subtopic, Topic } from '../src/questions/types'
import { circle } from './circle'
import { fall } from './fall'
import { math } from './math'
import { newton } from './newton'
import { units } from './units'
import { velocity } from './velocity'

export const topics: Topic[] = [units, math, velocity, fall, newton, circle]

export function findSubtopic(id: string): { topic: Topic; subtopic: Subtopic } | null {
  for (const topic of topics) {
    const subtopic = topic.subtopics.find((s) => s.id === id)
    if (subtopic) return { topic, subtopic }
  }
  return null
}
