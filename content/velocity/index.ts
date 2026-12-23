import { DIFFICULTIES, type Subtopic, type Topic } from '../../src/questions/types'
import { storyBonus } from '../extra/story-bonus'
import { storyVariants } from '../extra/story-variants'
import { extraVelocity } from '../extra/velocity'
import { distance } from './1-distance'
import { average } from './2-average'
import { positionGraph } from './3-position-graph'
import { meeting } from './4-meeting'
import { acceleration } from './5-acceleration'
import { speedGraph } from './6-speed-graph'
import { constantAcceleration } from './7-constant-acceleration'

const added = [...extraVelocity, ...storyVariants, ...storyBonus]

/** מוסיף לתת נושא את השאלות בסגנון הספר, מהקלה לקשה. הסדר של השאלות הקודמות לא משתנה */
const withExtras = (s: Subtopic): Subtopic => ({
  ...s,
  templates: [...s.templates, ...added.filter((e) => e.subtopicId === s.id).map((e) => e.template)].sort(
    (a, b) => DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty),
  ),
})

/** תת נושא בלי תבניות מוצג באפליקציה כ״בקרוב״. */
export const velocity: Topic = {
  id: 'velocity',
  title: 'מהירות',
  subtopics: [distance, average, positionGraph, meeting, acceleration, speedGraph, constantAcceleration].map(withExtras),
}
