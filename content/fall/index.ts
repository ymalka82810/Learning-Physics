import type { Topic } from '../../src/questions/types'
import { withExtras } from '../extra/with-extras'
import { freeFall } from './1-free-fall'
import { verticalThrow } from './2-vertical-throw'
import { horizontalThrow } from './3-horizontal-throw'
import { obliqueThrow } from './4-oblique-throw'

export const fall: Topic = { id: 'fall', title: 'נפילה וזריקה', subtopics: [freeFall, verticalThrow, horizontalThrow, obliqueThrow].map(withExtras) }
