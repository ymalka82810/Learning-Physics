import type { Subtopic, Topic } from '../src/questions/types'
import { newton } from './newton'
import { velocity } from './velocity'

export const topics: Topic[] = [velocity, newton]

export function findSubtopic(id: string): { topic: Topic; subtopic: Subtopic } | null {
  for (const topic of topics) {
    const subtopic = topic.subtopics.find((s) => s.id === id)
    if (subtopic) return { topic, subtopic }
  }
  return null
}
