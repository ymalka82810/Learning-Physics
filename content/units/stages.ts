import { mission } from '../../src/story/mission'
import { signSections, speedSections, type Sign, type Speed } from './sections'

export const unitStages = [
  mission<Sign>({
    subtopicId: 'units-1',
    templateId: 'units-1-distance',
    sections: signSections,
    title: 'השלט בצד הדרך',
    event: ['השלט הראשון מראה קילומטרים, אבל בקשר מדברים רק במטרים.'],
    win: 'דיווחתם במטרים, והמוקד מרוצה.',
    fail: 'האפסים התבלבלו, והמוקד מבקש שוב.',
  }),
  mission<Speed>({
    subtopicId: 'units-1',
    templateId: 'units-1-speed',
    sections: speedSections,
    title: 'מד המהירות',
    event: ['מד המהירות במכונית מדבר בקמ״ש. הנוסחאות שלכם מדברות במטרים לשנייה.'],
    win: 'תרגמתם מקמ״ש לשפת הפיזיקה.',
    fail: 'התרגום יצא עקום. זוכרים את ה־3.6?',
  }),
]
