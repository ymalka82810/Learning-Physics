import type { Topic } from '../../src/questions/types'
import { withExtras } from '../extra/with-extras'
import { unitConversion } from './1-units'

export const units: Topic = { id: 'units', title: 'מתחילים: יחידות', subtopics: [unitConversion].map(withExtras) }
