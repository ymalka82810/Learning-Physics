import type { Topic } from '../../src/questions/types'
import { withExtras } from '../extra/with-extras'
import { periodAndSpeed } from './1-period'
import { centripetal } from './2-centripetal'
import { flatCircle } from './3-flat'
import { tangential } from './4-tangential'
import { verticalCircle } from './5-vertical'

export const circle: Topic = { id: 'circle', title: 'תנועה מעגלית', subtopics: [periodAndSpeed, centripetal, flatCircle, tangential, verticalCircle].map(withExtras) }
