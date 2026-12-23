import type { Subtopic, Topic } from '../../src/questions/types'
import { extraVelocity } from '../extra/velocity'
import { distance } from './1-distance'
import { average } from './2-average'
import { positionGraph } from './3-position-graph'
import { meeting } from './4-meeting'
import { acceleration } from './5-acceleration'
import { speedGraph } from './6-speed-graph'
import { constantAcceleration } from './7-constant-acceleration'

/** מוסיף לתת נושא את שאלות התרגול שאינן במפה */
const withExtras = (s: Subtopic): Subtopic => ({
  ...s,
  templates: [...s.templates, ...extraVelocity.filter((e) => e.subtopicId === s.id).map((e) => e.template)],
})

/** תת נושא בלי תבניות מוצג באפליקציה כ״בקרוב״. */
export const velocity: Topic = {
  id: 'velocity',
  title: 'מהירות',
  subtopics: [distance, average, positionGraph, meeting, acceleration, speedGraph, constantAcceleration].map(withExtras),
}
