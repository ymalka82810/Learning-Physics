import { mission } from '../../src/story/mission'
import * as math from './sections'
import { ladderText, type Ladder } from './1-trig'
import { windText, type Wind } from './2-vectors'

/*
 * כלים מתמטיים: שלבי רשות בפרק הראשון. הם לא חוסמים את ההמשך ולא נדרשים לפרק הבא.
 */

export const mathMissions = [
  mission<Ladder>({
    subtopicId: 'math-1',
    templateId: 'math-1-ladder',
    bonus: true,
    sections: math.ladder,
    title: 'הסולם אל גג המחסן',
    event: ['לפני היציאה צריך להוריד ציוד מעליית הגג של המחסן.', 'יש סולם, והשאלה היא אם הוא מגיע.'],
    guess: {
      ask: 'מקרבים את תחתית הסולם אל הקיר. מה קורה לגובה שאליו הוא מגיע?',
      options: ['הוא גדל', 'הוא קטן', 'הוא לא משתנה'],
      right: 0,
      why: 'הסולם נעשה תלול יותר, הזווית גדלה, ואיתה הסינוס.',
    },
    text: ladderText,
    miss: { low: 'לקחתם סולם נוסף, בלי צורך.', high: 'טיפסתם, והגג עוד היה רחוק מהידיים.' },
    win: 'הסולם מגיע בדיוק, והציוד על המשאית.',
    fail: 'הסולם לא היה במקום שחשבתם.',
  }),
  mission<Wind>({
    subtopicId: 'math-2',
    templateId: 'math-2-wind',
    bonus: true,
    sections: math.wind,
    title: 'הרחפן ברוח',
    event: ['שולחים רחפן לבדוק את הכביש, והרוח מהצד לוקחת אותו איתה.', 'כדי למצוא אותו בחזרה צריך לדעת כמה מהר הוא זז באמת.'],
    guess: {
      ask: 'רחפן טס מזרחה ורוח דוחפת אותו צפונה. לאן הוא זז?',
      options: ['מזרחה בלבד', 'באלכסון בין צפון למזרח', 'קודם מזרחה ואז צפונה'],
      right: 1,
      why: 'שתי התנועות קורות באותו זמן, ויחד הן תנועה באלכסון.',
    },
    text: windText,
    miss: { low: 'חיפשתם את הרחפן קרוב מדי.', high: 'חיפשתם אותו רחוק מדי, מעבר לנחל.' },
    win: 'הרחפן נמצא בדיוק איפה שחישבתם.',
    fail: 'הרחפן נעלם מאחורי העצים.',
  }),
]

export const mathStages = [
  mission<Ladder>({
    subtopicId: 'math-1',
    templateId: 'math-1-ramp',
    bonus: true,
    sections: math.ramp,
    title: 'הרמפה למרפסת',
    event: ['את הארגזים הכבדים לא מרימים. בונים להם רמפה מקרשים, וצריך לדעת כמה קרשים להביא.'],
    win: 'הקרשים באורך הנכון, והארגזים עולים בקלות.',
    fail: 'הקרשים קצרים מדי, והרמפה נשארה באוויר.',
  }),
  mission<{ d: number }>({
    subtopicId: 'math-1',
    templateId: 'math-1-tree',
    bonus: true,
    sections: math.tree,
    title: 'העץ שמעל המחסה',
    event: ['העץ ליד המחסה נוטה. לפני שחונים מתחתיו, מודדים כמה הוא גבוה בלי לטפס.'],
    win: 'חניתם במרחק בטוח.',
    fail: 'ההערכה הייתה רחוקה, והמשאית זזה פעם נוספת.',
  }),
  mission<{ F: number; angle: number; sin: number; cos: number }>({
    subtopicId: 'math-2',
    templateId: 'math-2-rope',
    bonus: true,
    sections: math.rope,
    title: 'ארגז בחבל',
    event: ['גוררים ארגז אל המשאית בחבל. כמה מהמשיכה באמת מקדמת אותו?'],
    win: 'הבנתם לאן הלך כל חלק מהכוח.',
    fail: 'משכתם חזק, אבל בעיקר כלפי מעלה.',
  }),
  mission<{ F1: number; F2: number; angle: number; sin: number; cos: number }>({
    subtopicId: 'math-2',
    templateId: 'math-2-two',
    bonus: true,
    sections: math.two,
    title: 'שתי ידיים, שני כיוונים',
    event: ['ארגז תקוע, ושני עובדים מושכים אותו, כל אחד לכיוון אחר.'],
    win: 'ידעתם בדיוק כמה כוח פועל על הארגז.',
    fail: 'חיברתם את הכוחות כמו מספרים, והארגז התנהג אחרת.',
  }),
]
