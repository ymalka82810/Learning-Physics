import type { Topic } from '../../src/questions/types'
import { withExtras } from '../extra/with-extras'
import { distance } from './1-distance'
import { average } from './2-average'
import { positionGraph } from './3-position-graph'
import { meeting } from './4-meeting'
import { acceleration } from './5-acceleration'
import { speedGraph } from './6-speed-graph'
import { constantAcceleration } from './7-constant-acceleration'

/** תת נושא בלי תבניות מוצג באפליקציה כ״בקרוב״. */
export const velocity: Topic = {
  id: 'velocity',
  title: 'מהירות',
  subtopics: [distance, average, positionGraph, meeting, acceleration, speedGraph, constantAcceleration].map(withExtras),
}
