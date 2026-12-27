import type { Topic } from '../types'
import { circleTopics } from './circle'
import { forceTopics } from './forces'
import { graphTopics } from './graphs'
import { motionTopics } from './motion'
import { plainTopics } from './plain'

export const TOPICS: Topic[] = [...motionTopics, ...graphTopics, ...forceTopics, ...circleTopics, ...plainTopics]
/** null כשהנושא הוסר מהאתר */
export const topicOf = (id: string) => TOPICS.find((topic) => topic.id === id) ?? null
