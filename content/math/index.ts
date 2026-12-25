import type { Topic } from '../../src/questions/types'
import { withExtras } from '../extra/with-extras'
import { trigonometry } from './1-trig'
import { vectors } from './2-vectors'

export const math: Topic = { id: 'math', title: 'כלים מתמטיים (רשות)', subtopics: [trigonometry, vectors].map(withExtras) }
