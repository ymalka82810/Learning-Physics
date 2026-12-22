import type { Topic } from '../../src/questions/types'
import { secondLaw } from './4-second-law'

/** תת נושא בלי תבניות מוצג באפליקציה כ״בקרוב״. */
export const newton: Topic = {
  id: 'newton',
  title: 'ניוטון',
  subtopics: [
    { id: 'newton-1', title: 'כוח ושקול כוחות', templates: [] },
    { id: 'newton-2', title: 'תרשים כוחות', templates: [] },
    { id: 'newton-3', title: 'החוק הראשון: התמדה', templates: [] },
    secondLaw,
    { id: 'newton-5', title: 'משקל ונורמל', templates: [] },
    { id: 'newton-6', title: 'החוק השלישי', templates: [] },
    { id: 'newton-7', title: 'גופים מחוברים', templates: [] },
    { id: 'newton-8', title: 'חיכוך', templates: [] },
    { id: 'newton-9', title: 'מישור משופע', templates: [] },
  ],
}
