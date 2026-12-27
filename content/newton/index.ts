import type { Topic } from '../../src/questions/types'
import { withExtras } from '../extra/with-extras'
import { netForce } from './1-net-force'
import { forceDiagram } from './2-force-diagram'
import { firstLaw } from './3-first-law'
import { secondLaw } from './4-second-law'
import { weightAndNormal } from './5-weight'
import { thirdLaw } from './6-third-law'
import { connectedBodies } from './7-connected'
import { friction } from './8-friction'
import { inclinedPlane } from './9-slope'
import { staticFriction } from './10-static'
import { stacked } from './11-stacked'
import { slopeForces } from './12-slope-forces'
import { multiBody } from './13-multi'
import { spring } from './14-spring'
import { differentAccelerations } from './15-different'

/** תת נושא בלי תבניות מוצג באפליקציה כ״בקרוב״. */
export const newton: Topic = {
  id: 'newton',
  title: 'ניוטון',
  subtopics: [
    netForce,
    forceDiagram,
    firstLaw,
    secondLaw,
    weightAndNormal,
    thirdLaw,
    spring,
    friction,
    staticFriction,
    stacked,
    inclinedPlane,
    slopeForces,
    connectedBodies,
    multiBody,
    differentAccelerations,
  ].map(withExtras),
}
