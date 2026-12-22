import type { Topic } from '../../src/questions/types'
import { meeting } from './4-meeting'

/** תת נושא בלי תבניות מוצג באפליקציה כ״בקרוב״. */
export const velocity: Topic = {
  id: 'velocity',
  title: 'מהירות',
  subtopics: [
    { id: 'velocity-1', title: 'דרך והעתק', templates: [] },
    { id: 'velocity-2', title: 'מהירות קבועה וממוצעת', templates: [] },
    { id: 'velocity-3', title: 'גרף מקום־זמן', templates: [] },
    meeting,
    { id: 'velocity-5', title: 'תאוצה', templates: [] },
    { id: 'velocity-6', title: 'גרף מהירות־זמן', templates: [] },
    { id: 'velocity-7', title: 'תנועה בתאוצה קבועה', templates: [] },
  ],
}
