import type { Topic } from '../types'
import { forceTopics } from './forces'
import { motionTopics } from './motion'
import { plainTopics } from './plain'

export const TOPICS: Topic[] = [...motionTopics, ...forceTopics, ...plainTopics]
/** null כשהנושא הוסר מהאתר */
export const topicOf = (id: string) => TOPICS.find((topic) => topic.id === id) ?? null
